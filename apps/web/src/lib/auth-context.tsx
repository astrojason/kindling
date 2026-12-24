"use client";

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { createAuth } from "@random-knowledge/shared/create-auth-context";
import { auth } from "@/lib/firebase";

export const { AuthProvider, useAuth } = createAuth(
  (next: (user: User | null) => void, failed) => onAuthStateChanged(auth, next, failed),
  ({ clearError, attempt }) => ({
    signIn: () => {
      clearError();
      return attempt(() => signInWithPopup(auth, new GoogleAuthProvider()), "Sign-in failed");
    },
    signOut: () => {
      clearError();
      return attempt(() => firebaseSignOut(auth), "Sign-out failed");
    },
  })
);
