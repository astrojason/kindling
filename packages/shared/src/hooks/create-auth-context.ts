import type { User } from "firebase/auth";
import { createContext, createElement, useContext, type ReactNode } from "react";
import type { AuthClaims } from "../auth-guard";
import { useAuthState, type SubscribeToAuth } from "./use-auth-state";

/** What every app's auth context holds; each adds its own ways of signing in. */
export interface BaseAuthValue<U = User> {
  user: U | null;
  claims: AuthClaims | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

type Session = Pick<ReturnType<typeof useAuthState>, "clearError" | "attempt">;

/** The provider and hook of an app's auth: `subscribe` watches its Firebase, `actions` are its ways in and out. */
export function createAuth<U extends Pick<User, "getIdTokenResult">, Actions extends object>(
  subscribe: SubscribeToAuth<U>,
  actions: (session: Session) => Actions
) {
  const AuthContext = createContext<(Actions & Omit<BaseAuthValue<U>, "signIn" | "signOut">) | null>(null);

  function AuthProvider({ children }: { children: ReactNode }) {
    const { user, claims, loading, error, clearError, attempt } = useAuthState(subscribe);
    const value = { user, claims, loading, error, ...actions({ clearError, attempt }) };
    return createElement(AuthContext.Provider, { value }, children);
  }

  function useAuth() {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used within an AuthProvider");
    return value;
  }

  return { AuthProvider, useAuth };
}
