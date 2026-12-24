import type { User } from "@firebase/auth";
import type { AuthClaims } from "@random-knowledge/shared/auth-guard";
import { useAccessStatus as useSharedAccessStatus } from "@random-knowledge/shared/use-access-status";
import * as store from "../lib/firestore";
import { notifyAdminsOfPending } from "../lib/notifyAdmins";

const platform = { store, notifyAdmins: notifyAdminsOfPending };

export function useAccessStatus(user: User | null, claims: AuthClaims | null) {
  return useSharedAccessStatus(platform, user, claims);
}
