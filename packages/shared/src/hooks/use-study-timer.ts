import { useCallback, useState } from "react";
import { todayStr } from "../date";
import { createStudyTimer } from "../study-timer";

interface Options {
  uid: string;
  maxSegmentSeconds: number;
  now: () => number;
  addStats: (uid: string, date: string, stats: { seconds: number }) => Promise<unknown>;
  /** Tells the person the time could not be recorded; must outlive the screen. */
  onError: (message: string) => void;
}

/**
 * A study timer for a screen, plus `flush` to add the seconds it has counted to today's learning time (the same
 * `seconds` that lessons and card reviews feed).
 */
export function useStudyTimer({ uid, maxSegmentSeconds, now, addStats, onError }: Options) {
  const [timer] = useState(() => createStudyTimer(now, maxSegmentSeconds));

  const flush = useCallback(async () => {
    const seconds = timer.take();
    if (seconds <= 0) return;
    try {
      await addStats(uid, todayStr(), { seconds });
    } catch (err) {
      console.error("Failed to record study time", err);
      onError(err instanceof Error ? err.message : String(err));
    }
  }, [timer, uid, addStats, onError]);

  return { timer, flush };
}
