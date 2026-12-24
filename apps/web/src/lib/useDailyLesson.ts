"use client";

import { useEffect } from "react";
import type { User } from "firebase/auth";
import { useDailyLesson as useSharedDailyLesson } from "@random-knowledge/shared/use-daily-lesson";
import { syncAppBadge } from "@/lib/app-badge";
import * as store from "@/lib/firestore";

const platform = {
  store,
  postGenerate: (init: { headers: Record<string, string>; body: string }) => fetch("/api/generate-lesson", { method: "POST", ...init }),
  isForeground: () => document.visibilityState === "visible",
  onResume(resume: () => void) {
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  },
};

export function useDailyLesson(user: User | null) {
  const daily = useSharedDailyLesson(platform, user);
  const { phase } = daily;

  useEffect(() => {
    syncAppBadge(phase === "prereview" || phase === "lesson" || phase === "quiz");
  }, [phase]);

  return daily;
}
