import { useEffect, type RefObject } from "react";
import { todayStr } from "../date";
import type { LessonPlatform, Phase } from "./types";

/**
 * Loads the next day's lesson on local midnight, on coming back to the app, or after a timezone change.
 * An in-progress quiz finishes on its original lesson date first.
 */
export function useDateRefresh(platform: LessonPlatform, { date, phase, busy, load }: { date: string; phase: Phase; busy: RefObject<boolean>; load: () => Promise<void> }) {
  useEffect(() => {
    const refreshDate = () => {
      if (platform.isForeground() && phase !== "quiz" && !busy.current && todayStr() !== date) void load();
    };
    const timer = setInterval(refreshDate, 1000);
    const unsubscribe = platform.onResume(refreshDate);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [platform, date, phase, busy, load]);
}
