import { onAuthStateChanged, signOut as firebaseSignOut, type User } from "@firebase/auth";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { createContext, useContext, type ReactNode } from "react";
import type { AuthClaims } from "@random-knowledge/shared/auth-guard";
import { useAuthState, type SubscribeToAuth } from "@random-knowledge/shared/hooks/use-auth-state";
import { auth } from "./firebase";
import { signInWithApple } from "./appleSignIn";
import { signInWithEmail } from "./emailSignIn";
import { signInWithGoogle } from "./googleSignIn";

interface AuthContextValue {
  user: User | null;
  claims: AuthClaims | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signInApple: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const subscribe: SubscribeToAuth<User> = (next, failed) => onAuthStateChanged(auth, next, failed);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, claims, loading, error, clearError, attempt } = useAuthState(subscribe);

  const runSignIn = (flow: () => Promise<unknown>) => {
    clearError();
    return attempt(flow, "Sign-in failed");
  };
  const signIn = () => runSignIn(signInWithGoogle);
  const signInApple = () => runSignIn(signInWithApple);
  const signInEmail = (email: string, password: string) => runSignIn(() => signInWithEmail(email, password));

  const signOut = async () => {
    clearError();
    // A Google failure is reported but must not keep the person signed in to the app.
    await attempt(() => GoogleSignin.signOut(), "Google sign-out failed");
    await attempt(() => firebaseSignOut(auth), "Sign-out failed");
  };

  return (
    <AuthContext.Provider value={{ user, claims, loading, error, signIn, signInApple, signInEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
