"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import type { AccessRequest } from "@/lib/auth-guard";
import { listAccessRequests } from "@/lib/firestore";

/** Every access request, and saving a change to one of them. Failures are logged and passed to `onError`. */
export function useAccessRequests(onError: (message: string) => void) {
  const toast = useToast();
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);

  useEffect(() => {
    listAccessRequests()
      .then(setRequests)
      .catch((err) => {
        console.error("Failed to load access requests", err);
        onError(err instanceof Error ? err.message : "Failed to load access requests");
      });
  }, [onError]);

  /** Saves a change to one request, then mirrors it locally. */
  async function change(uid: string, save: () => Promise<void>, patch: Partial<AccessRequest>, failure: string, confirmation: string) {
    try {
      await save();
      toast(confirmation);
      setRequests((prev) => prev?.map((r) => (r.uid === uid ? { ...r, ...patch } : r)) ?? null);
    } catch (err) {
      console.error(failure, err);
      onError(err instanceof Error ? err.message : failure);
    }
  }

  const nameOf = (uid: string) => {
    const who = requests?.find((r) => r.uid === uid);
    return who?.displayName ?? who?.email ?? uid;
  };

  return { requests, change, nameOf };
}
