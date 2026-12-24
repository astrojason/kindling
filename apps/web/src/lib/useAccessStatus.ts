"use client";

import type { User } from "firebase/auth";
import { useAccessStatus as useSharedAccessStatus } from "@random-knowledge/shared/use-access-status";
import type { AuthClaims } from "@/lib/auth-guard";
import * as store from "@/lib/firestore";
import { notifyAdminsOfPending } from "@/lib/notify-admins";

const platform = {
  store,
  notifyAdmins: (getToken: () => Promise<string>) => notifyAdminsOfPending(getToken),
};

export function useAccessStatus(user: User | null, claims: AuthClaims | null) {
  return useSharedAccessStatus(platform, user, claims);
}
