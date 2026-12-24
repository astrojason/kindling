"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { useAuthState, type SubscribeToAuth } from "@random-knowledge/shared/hooks/use-auth-state";
import { auth } from "@/lib/firebase";
import type { AuthClaims } from "@/lib/auth-guard";

interface AuthContextValue {
  user: User | null;
  claims: AuthClaims | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const subscribe: SubscribeToAuth<User> = (next, failed) => onAuthStateChanged(auth, next, failed);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, claims, loading, error, clearError, attempt } = useAuthState(subscribe);

  const signIn = () => {
    clearError();
    return attempt(() => signInWithPopup(auth, new GoogleAuthProvider()), "Sign-in failed");
  };

  const signOut = () => {
    clearError();
    return attempt(() => firebaseSignOut(auth), "Sign-out failed");
  };

  return (
    <AuthContext.Provider value={{ user, claims, loading, error, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
