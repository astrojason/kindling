"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { requestJson } from "@/lib/api-client";

type TokenSource = { getIdToken(): Promise<string> };

function withRole(admins: Set<string> | null, uid: string, isAdmin: boolean): Set<string> {
  const next = new Set(admins ?? []);
  if (isAdmin) next.add(uid);
  else next.delete(uid);
  return next;
}

/** Who holds the admin claim, and switching it. Pass the signed-in user only when they are a superadmin. */
export function useAdminRoles(superadmin: TokenSource | null, nameOf: (uid: string) => string, onError: (message: string | null) => void) {
  const toast = useToast();
  const [admins, setAdmins] = useState<Set<string> | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    if (!superadmin) return;
    superadmin.getIdToken()
      .then((token) => requestJson("/api/admin/roles", token))
      .then((data) => setAdmins(new Set(data.admins as string[])))
      .catch((err) => {
        console.error("Failed to load the admins", err);
        onError(err instanceof Error ? err.message : "Failed to load the admins");
      });
  }, [superadmin, onError]);

  async function toggle(uid: string, makeAdmin: boolean) {
    if (!superadmin) return;
    const name = nameOf(uid);
    setBusyUid(uid);
    onError(null);
    try {
      await requestJson("/api/admin/set-admin", await superadmin.getIdToken(), { method: "POST", body: JSON.stringify({ uid, admin: makeAdmin }) });
      setAdmins((prev) => withRole(prev, uid, makeAdmin));
      toast(makeAdmin ? `${name} is now an admin. They must sign in again to use it.` : `${name} is no longer an admin.`);
    } catch (err) {
      console.error("Failed to change the admin role", err);
      onError(err instanceof Error ? err.message : "Failed to change the admin role");
    } finally {
      setBusyUid(null);
    }
  }

  return { admins, busyUid, toggle };
}
