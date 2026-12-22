import type { User } from "@firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { canManageAccess, resolveAccess, type AuthClaims, type ResolvedAccess } from "@random-knowledge/shared/auth-guard";
import { getAccessRequest, recordAccessRequest } from "../lib/firestore";
import { notifyAdminsOfPending } from "../lib/notifyAdmins";

export function useAccessStatus(user: User | null, claims: AuthClaims | null) {
  const [status, setStatus] = useState<ResolvedAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // `user` and `claims` land in separate renders (see auth-context.tsx),
  // so this can be invoked again — with the real claims — before an
  // earlier claims=null resolution's Firestore round trip finishes. This
  // token makes a superseded resolution a no-op instead of letting it
  // overwrite a newer, already-applied result.
  const latestRequest = useRef(0);

  const resolve = useCallback(async () => {
    const requestId = ++latestRequest.current;
    if (!user) {
      setStatus(null);
      setLoading(false);
      return;
    }
    if (canManageAccess(claims)) {
      setStatus(resolveAccess(user.uid, claims, null));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      await recordAccessRequest(user);
      const req = await getAccessRequest(user.uid);
      if (requestId !== latestRequest.current) return;
      const resolved = resolveAccess(user.uid, claims, req);
      setStatus(resolved);
      // Still waiting: make sure the admins have been told (the server announces each request only once).
      if (resolved === "pending") {
        try {
          await notifyAdminsOfPending(() => user.getIdToken());
        } catch (notifyErr) {
          setError(notifyErr instanceof Error ? notifyErr.message : "Could not notify the admins — they will see your request when they check the access page");
        }
      }
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : "Failed to check access status");
      setStatus(null);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [user, claims]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    resolve();
  }, [resolve]);

  return { status, loading, error };
}
