"use client";

import { useCallback, useRef } from "react";
import { useStudyTimer } from "@/lib/useStudyTimer";
import { useVisibleStudyTime } from "@/lib/useVisibleStudyTime";

/** One stretch counts at most this long, so an article tab (or Explore) left open does not count as hours of study. */
const MAX_EXPLORE_SECONDS = 30 * 60;

/**
 * Counts time on Explore toward today's learning time: while the page is visible, and also while an article opened
 * from it is being read in another tab (until the user comes back), each stretch capped. Returns `articleOpened`,
 * to call when an article is opened.
 */
export function useExploreTime(uid: string) {
  const study = useStudyTimer(uid, MAX_EXPLORE_SECONDS);
  const reading = useRef(false);
  useVisibleStudyTime(study, reading);

  return useCallback(() => {
    reading.current = true;
  }, []);
}
