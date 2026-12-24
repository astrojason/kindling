import type { Firestore } from "firebase/firestore";
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { fromFirestoreLesson, toFirestoreLesson } from "../lesson-storage";
import type { Lesson, SharedLesson, StashEntry } from "../types";

export function createSharingApi(db: Firestore) {
  function toStashEntry(id: string, data: Record<string, unknown>): StashEntry {
    return {
      id,
      savedAt: data.savedAt as string,
      sharedBy: (data.sharedBy as string | null) ?? null,
      title: data.title as string,
      category: data.category as StashEntry["category"],
      lesson: fromFirestoreLesson(data.lesson as Parameters<typeof fromFirestoreLesson>[0]),
    };
  }

  const api = {
    /** Snapshots a lesson to shares/{id} (once per lesson date) and returns the id used in its share link. */
    async createShare(
      owner: { uid: string; displayName: string | null },
      date: string,
      lesson: Lesson
    ): Promise<string> {
      const pointerRef = doc(db, "users", owner.uid, "shares", date);
      const pointer = await getDoc(pointerRef);
      if (pointer.exists()) return pointer.data().shareId as string;

      const shareRef = doc(collection(db, "shares"));
      await setDoc(doc(db, "shares", shareRef.id), {
        ownerUid: owner.uid,
        ownerName: owner.displayName,
        date,
        title: lesson.title,
        category: lesson.category,
        createdAt: new Date().toISOString(),
        lesson: toFirestoreLesson(lesson),
      });
      await setDoc(pointerRef, { shareId: shareRef.id });
      return shareRef.id;
    },

    /** Readable only by accounts with app access (enforced by firestore.rules). */
    async getShare(id: string): Promise<SharedLesson | null> {
      const snap = await getDoc(doc(db, "shares", id));
      if (!snap.exists()) return null;
      const data = snap.data() as Omit<SharedLesson, "id" | "lesson"> & { lesson: Parameters<typeof fromFirestoreLesson>[0] };
      return {
        id,
        ownerName: data.ownerName,
        title: data.title,
        category: data.category,
        createdAt: data.createdAt,
        lesson: fromFirestoreLesson(data.lesson),
      };
    },

    /** Saves a copy of a shared lesson so it stays readable even if the share is later removed. */
    async addToStash(uid: string, share: SharedLesson): Promise<void> {
      await setDoc(doc(db, "users", uid, "stash", share.id), {
        savedAt: new Date().toISOString(),
        sharedBy: share.ownerName,
        title: share.title,
        category: share.category,
        lesson: toFirestoreLesson(share.lesson),
      });
    },

    async getStashEntry(uid: string, id: string): Promise<StashEntry | null> {
      const snap = await getDoc(doc(db, "users", uid, "stash", id));
      return snap.exists() ? toStashEntry(id, snap.data()) : null;
    },

    /** Newest saved first. */
    async getStash(uid: string): Promise<StashEntry[]> {
      const snap = await getDocs(collection(db, "users", uid, "stash"));
      return snap.docs.map((d) => toStashEntry(d.id, d.data())).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    },

    async removeFromStash(uid: string, id: string): Promise<void> {
      await deleteDoc(doc(db, "users", uid, "stash", id));
    },
  };
  return api;
}
