import type { User } from "firebase/auth";
import type { CategoryKey, Weights } from "../categories";
import type { createFirestoreApi } from "../firestore";
import type { HistoryEntry } from "../types";

export type Phase = "loading" | "categories" | "generating" | "error" | "prereview" | "lesson" | "quiz" | "done";

export type LessonStore = Pick<
  ReturnType<typeof createFirestoreApi>,
  | "addReviewCards" | "addStats" | "appendHistory" | "completeDailyLesson" | "getAccessRequest" | "getHistory" | "getLesson" | "getPreReviewEnabled"
  | "getProgress" | "getSelectedCategories" | "getStats" | "getStreak" | "getWeights" | "setLesson" | "setSelectedCategories" | "setWeights"
>;

/** What differs between web and mobile. Must be a stable object: define it outside the component. */
export interface LessonPlatform {
  store: LessonStore;
  /** POSTs the lesson request to the generate-lesson endpoint. */
  postGenerate: (init: { headers: Record<string, string>; body: string }) => Promise<Response>;
  /** Whether the app is in front of the person right now. */
  isForeground: () => boolean;
  /** Registers this device for notifications once someone is signed in (mobile). A failure is shown. */
  registerDevice?: (uid: string) => Promise<void>;
  /** Calls `resume` whenever the app comes back to the front; returns the unsubscribe. */
  onResume: (resume: () => void) => () => void;
}

/** What preparing more of today's plan needs from the load that started it. */
export interface PlanContext {
  user: User;
  weights: Weights;
  history: HistoryEntry[];
  categories: CategoryKey[];
  preReviewOn: boolean;
  paused: boolean;
}

export function errorMessageFor(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
