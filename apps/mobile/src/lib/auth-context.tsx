import { onAuthStateChanged, signOut as firebaseSignOut, type User } from "@firebase/auth";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { createAuth } from "@random-knowledge/shared/create-auth-context";
import { auth } from "./firebase";
import { signInWithApple } from "./appleSignIn";
import { signInWithEmail } from "./emailSignIn";
import { signInWithGoogle } from "./googleSignIn";

export const { AuthProvider, useAuth } = createAuth(
  (next: (user: User | null) => void, failed) => onAuthStateChanged(auth, next, failed),
  ({ clearError, attempt }) => {
    const runSignIn = (flow: () => Promise<unknown>) => {
      clearError();
      return attempt(flow, "Sign-in failed");
    };
    return {
      signIn: () => runSignIn(signInWithGoogle),
      signInApple: () => runSignIn(signInWithApple),
      signInEmail: (email: string, password: string) => runSignIn(() => signInWithEmail(email, password)),
      signOut: async () => {
        clearError();
        // A Google failure is reported but must not keep the person signed in to the app.
        await attempt(() => GoogleSignin.signOut(), "Google sign-out failed");
        await attempt(() => firebaseSignOut(auth), "Sign-out failed");
      },
    };
  }
);
