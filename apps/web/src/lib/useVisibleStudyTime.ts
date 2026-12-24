"use client";

import { useEffect, type RefObject } from "react";
import type { useStudyTimer } from "@/lib/useStudyTimer";

/**
 * Counts time while the page is visible, saving it when the page is hidden or left. While `awayIsStudy` is set (an
 * article opened from here is being read in another tab) a hidden page keeps counting.
 */
export function useVisibleStudyTime({ timer, flush }: ReturnType<typeof useStudyTimer>, awayIsStudy?: RefObject<boolean>) {
  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === "hidden") {
        if (!awayIsStudy?.current) timer.pause();
        void flush();
        return;
      }
      if (awayIsStudy) awayIsStudy.current = false;
      void flush();
      timer.start();
    }
    if (document.visibilityState !== "hidden") timer.start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      timer.pause();
      void flush();
    };
  }, [timer, flush, awayIsStudy]);
}
