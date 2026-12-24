import type { User } from "@firebase/auth";
import { AppState } from "react-native";
import { useDailyLesson as useSharedDailyLesson } from "@random-knowledge/shared/use-daily-lesson";
import * as store from "../lib/firestore";
import { registerPushToken } from "../lib/pushToken";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const platform = {
  store,
  // The badge-only push the daily-lesson cron sends once per user; a no-op if already registered this session.
  registerDevice: registerPushToken,
  async postGenerate(init: { headers: Record<string, string>; body: string }) {
    if (!API_BASE_URL) throw new Error("EXPO_PUBLIC_API_BASE_URL is not set — see apps/mobile/.env.local.example.");
    return fetch(`${API_BASE_URL}/api/generate-lesson`, { method: "POST", ...init });
  },
  isForeground: () => AppState.currentState === "active",
  onResume(resume: () => void) {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") resume();
    });
    return () => subscription.remove();
  },
};

export function useDailyLesson(user: User | null) {
  return useSharedDailyLesson(platform, user);
}
