import type { Firestore } from "firebase/firestore";
import { createAccessApi } from "./firestore-api/access";
import { createAccountApi } from "./firestore-api/account";
import { createLessonApi } from "./firestore-api/lessons";
import { createProfileApi } from "./firestore-api/profile";
import { createSharingApi } from "./firestore-api/sharing";

/**
 * Binds every Firestore helper to a specific `db` instance so each app
 * (web, mobile) can initialize Firebase its own way while sharing this
 * read/write logic.
 */
export function createFirestoreApi(db: Firestore) {
  return {
    ...createProfileApi(db),
    ...createLessonApi(db),
    ...createAccessApi(db),
    ...createSharingApi(db),
    ...createAccountApi(db),
  };
}

export type FirestoreApi = ReturnType<typeof createFirestoreApi>;
