import type { Firestore } from "firebase/firestore";
import { collection, deleteDoc, doc, getDocs } from "firebase/firestore";

export function createAccountApi(db: Firestore) {
  const api = {
    /** Deletes every document under users/{uid} — streak, weights, history, lessons, progress, stash, share pointers (the shares/ snapshots friends already opened stay). */
    async resetAllUserData(uid: string): Promise<void> {
      const metaDocs = ["streak", "weights", "history", "categories", "stats"].map((id) => doc(db, "users", uid, "meta", id));
      const [lessonDocs, progressDocs, stashDocs, shareDocs, cardDocs] = await Promise.all(
        ["lessons", "progress", "stash", "shares", "reviewCards"].map((name) => getDocs(collection(db, "users", uid, name)))
      );
      await Promise.all([
        ...metaDocs.map((d) => deleteDoc(d)),
        ...[lessonDocs, progressDocs, stashDocs, shareDocs, cardDocs].flatMap((snap) => snap.docs.map((d) => deleteDoc(d.ref))),
      ]);
    },

    /**
     * Deletes everything stored about a user: the shares/ snapshots they created (not just the pointers to
     * them), all of users/{uid}, and their access request last, so a failure part-way can be retried.
     */
    async deleteAccountData(uid: string): Promise<void> {
      const pointers = await getDocs(collection(db, "users", uid, "shares"));
      await Promise.all(pointers.docs.map((d) => deleteDoc(doc(db, "shares", d.data().shareId as string))));
      await api.resetAllUserData(uid);
      await deleteDoc(doc(db, "users", uid, "meta", "pushToken"));
      await deleteDoc(doc(db, "users", uid, "meta", "settings"));
      await deleteDoc(doc(db, "accessRequests", uid));
    },
  };
  return api;
}
