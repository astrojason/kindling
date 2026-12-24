"use client";

import { useCallback } from "react";
import { useStudyTimer as useSharedStudyTimer } from "@random-knowledge/shared/hooks/use-study-timer";
import { useToast } from "@/components/Toast";
import { nowMs } from "@/lib/clock";
import { addStats } from "@/lib/firestore";

export function useStudyTimer(uid: string, maxSegmentSeconds: number) {
  const toast = useToast();
  // A toast outlives the page that was being timed.
  const onError = useCallback((message: string) => toast(`Your study time could not be recorded: ${message}`), [toast]);
  return useSharedStudyTimer({ uid, maxSegmentSeconds, now: nowMs, addStats, onError });
}
