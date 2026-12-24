"use client";

import { useState } from "react";
import { AdminAccessList } from "@/components/admin/AdminAccessList";
import { LoadingView } from "@/components/lesson/LoadingView";
import { useAccessRequests } from "@/lib/useAccessRequests";
import { useAdminRoles } from "@/lib/useAdminRoles";
import { useAuth } from "@/lib/auth-context";
import { isSuperadmin, requestsForAdmin } from "@/lib/auth-guard";
import { grantAccess, revokeAccess, setAutoGeneration } from "@/lib/firestore";

export default function AdminAccessPage() {
  const { user, claims } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { requests, change, nameOf } = useAccessRequests(setError);
  const superadmin = isSuperadmin(claims);
  const roles = useAdminRoles(superadmin ? user : null, nameOf, setError);

  if (!user) return null;

  return (
    <div>
      <h1 className="mb-5 font-heading text-xl font-bold text-fg-strong lg:hidden">Manage access</h1>
      {error && <p role="alert" className="mb-4 text-sm text-rust">{error}</p>}
      {requests === null ? (
        !error && <LoadingView text="Loading requests" />
      ) : (
        <AdminAccessList
          requests={requestsForAdmin(requests, user.uid)}
          canChangeAutoGeneration={superadmin}
          adminUids={roles.admins ?? undefined}
          onToggleAdmin={superadmin && roles.admins ? (uid, makeAdmin) => void roles.toggle(uid, makeAdmin) : undefined}
          busyUid={roles.busyUid}
          onGrant={(uid) => change(uid, () => grantAccess(uid, user.uid), { status: "granted" }, "Failed to grant access", "Access granted.")}
          onRevoke={(uid) => change(uid, () => revokeAccess(uid), { status: "revoked" }, "Failed to revoke access", "Access revoked.")}
          onToggleAutoGeneration={(uid, enabled) =>
            change(uid, () => setAutoGeneration(uid, enabled), { autoGeneration: enabled }, "Failed to change auto generation",
              enabled ? "Auto lessons turned on." : "Auto lessons turned off.")}
        />
      )}
    </div>
  );
}
