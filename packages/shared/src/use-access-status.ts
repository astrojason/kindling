import type { User } from "firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { canManageAccess, resolveAccess, type AuthClaims, type ResolvedAccess } from "./auth-guard";
import type { createFirestoreApi } from "./firestore";

/** What differs between web and mobile. Must be a stable object: define it outside the component. */
export interface AccessPlatform {
  store: Pick<ReturnType<typeof createFirestoreApi>, "getAccessRequest" | "recordAccessRequest">;
  notifyAdmins: (getToken: () => Promise<string>) => Promise<unknown>;
}

const NOTIFY_FAILED = "Could not notify the admins — they will see your request when they check the access page";

export function useAccessStatus(platform: AccessPlatform, user: User | null, claims: AuthClaims | null) {
  const [status, setStatus] = useState<ResolvedAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // `user` and `claims` land in separate renders (see auth-context.tsx), so this can be invoked again, with the real
  // claims, before an earlier claims=null resolution's Firestore round trip finishes. This token makes a superseded
  // resolution a no-op instead of letting it overwrite a newer, already-applied result.
  const latestRequest = useRef(0);

  const settle = useCallback((resolved: ResolvedAccess | null) => {
    setStatus(resolved);
    setLoading(false);
  }, []);

  /** Still waiting: make sure the admins have been told (the server announces each request only once). */
  const tellAdmins = useCallback(async (waiting: User) => {
    try {
      await platform.notifyAdmins(() => waiting.getIdToken());
    } catch (err) {
      setError(err instanceof Error ? err.message : NOTIFY_FAILED);
    }
  }, [platform]);

  const check = useCallback(async (signedIn: User, requestId: number) => {
    setLoading(true);
    try {
      await platform.store.recordAccessRequest(signedIn);
      const request = await platform.store.getAccessRequest(signedIn.uid);
      if (requestId !== latestRequest.current) return;
      const resolved = resolveAccess(signedIn.uid, claims, request);
      settle(resolved);
      if (resolved === "pending") await tellAdmins(signedIn);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      console.error("Failed to check access status", err);
      setError(err instanceof Error ? err.message : "Failed to check access status");
      settle(null);
    }
  }, [platform, claims, settle, tellAdmins]);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    // Intentional: a remote-data fetch keyed off `user`/`claims`, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    if (!user) settle(null);
    else if (canManageAccess(claims)) settle(resolveAccess(user.uid, claims, null));
    else void check(user, requestId);
  }, [user, claims, settle, check]);

  return { status, loading, error };
}
