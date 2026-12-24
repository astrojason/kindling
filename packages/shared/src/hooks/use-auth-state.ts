import type { User } from "firebase/auth";
import { useCallback, useEffect, useState } from "react";
import type { AuthClaims } from "../auth-guard";

/** Subscribes to the platform's auth state; returns the unsubscribe. Must be a stable function. */
export type SubscribeToAuth<U> = (next: (user: U | null) => void, failed: (error: Error) => void) => () => void;

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Who is signed in, their claims, and the last auth failure in full. */
export function useAuthState<U extends Pick<User, "getIdTokenResult">>(subscribe: SubscribeToAuth<U>) {
  const [user, setUser] = useState<U | null>(null);
  const [claims, setClaims] = useState<AuthClaims | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const readClaims = useCallback(async (next: U | null) => {
    try {
      setClaims(next ? ((await next.getIdTokenResult()).claims as AuthClaims) : null);
    } catch (err) {
      console.error("Failed to read ID token claims", err);
      setClaims(null);
      setError(message(err, "Failed to read account permissions"));
    }
  }, []);

  useEffect(
    () =>
      subscribe(
        async (next) => {
          setUser(next);
          await readClaims(next);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      ),
    [subscribe, readClaims]
  );

  /** Runs a sign-in or sign-out step, keeping its failure. */
  const attempt = useCallback(async (step: () => Promise<unknown>, fallback: string) => {
    try {
      await step();
    } catch (err) {
      console.error(fallback, err);
      setError(message(err, fallback));
    }
  }, []);

  return { user, claims, loading, error, clearError: () => setError(null), attempt };
}
