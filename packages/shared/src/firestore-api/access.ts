import type { Firestore } from "firebase/firestore";
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, startAfter, updateDoc } from "firebase/firestore";
import type { AccessRequest } from "../auth-guard";
import { todayStr } from "../date";
import type { CronRunLogEntry, GenerationLogEntry } from "../types";

export function createAccessApi(db: Firestore) {
  /** Newest first; `after` is the `createdAt` of the last entry of the previous page. */
  async function listNewestFirst<T>(name: string, max: number, after: string | null): Promise<T[]> {
    const cursor = after ? [startAfter(after)] : [];
    const snap = await getDocs(query(collection(db, name), orderBy("createdAt", "desc"), ...cursor, limit(max)));
    return snap.docs.map((d) => d.data() as T);
  }

  const api = {
    /** Upserts the caller's own accessRequests/{uid} doc; throttled to one write per calendar day. */
    async recordAccessRequest(user: {
      uid: string;
      email: string | null;
      displayName: string | null;
    }): Promise<void> {
      const ref = doc(db, "accessRequests", user.uid);
      const snap = await getDoc(ref);
      const today = todayStr();
      if (!snap.exists()) {
        const request: AccessRequest = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          status: "pending",
          firstSeenAt: today,
          lastSeenAt: today,
        };
        await setDoc(ref, request);
        return;
      }
      const existing = snap.data() as AccessRequest;
      if (existing.lastSeenAt === today) return;
      await updateDoc(ref, { lastSeenAt: today, email: user.email, displayName: user.displayName });
    },

    async getAccessRequest(uid: string): Promise<AccessRequest | null> {
      const snap = await getDoc(doc(db, "accessRequests", uid));
      return snap.exists() ? (snap.data() as AccessRequest) : null;
    },

    /** Superadmin-only (enforced by firestore.rules): lists every access request. */
    async listAccessRequests(): Promise<AccessRequest[]> {
      const snap = await getDocs(collection(db, "accessRequests"));
      return snap.docs.map((d) => d.data() as AccessRequest);
    },

    /** Superadmin-only (enforced by firestore.rules). */
    async grantAccess(uid: string, grantedBy: string): Promise<void> {
      await updateDoc(doc(db, "accessRequests", uid), {
        status: "granted",
        grantedAt: todayStr(),
        grantedBy,
      });
    },

    /** Superadmin-only (enforced by firestore.rules). Off pauses nightly and on-demand generation: the user keeps seeing their last lesson. */
    async setAutoGeneration(uid: string, enabled: boolean): Promise<void> {
      await updateDoc(doc(db, "accessRequests", uid), { autoGeneration: enabled });
    },

    /** Superadmin-only (enforced by firestore.rules). */
    async revokeAccess(uid: string): Promise<void> {
      await updateDoc(doc(db, "accessRequests", uid), {
        status: "revoked",
        revokedAt: todayStr(),
      });
    },

    /** Superadmin-only (enforced by firestore.rules). Most recent generations first, one page at a time. */
    async listGenerationLog(max = 50, after: string | null = null): Promise<GenerationLogEntry[]> {
      return listNewestFirst<GenerationLogEntry>("generationLog", max, after);
    },

    /** Superadmin-only (enforced by firestore.rules). Most recent cron runs first, one page at a time. */
    async listCronRunLog(max = 50, after: string | null = null): Promise<CronRunLogEntry[]> {
      return listNewestFirst<CronRunLogEntry>("cronRunLog", max, after);
    },
  };
  return api;
}
