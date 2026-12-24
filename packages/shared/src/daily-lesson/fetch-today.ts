import type { User } from "firebase/auth";
import { CATEGORY_KEYS } from "../categories";
import { pausedFallbackDate } from "../paused-generation";
import type { LessonStore } from "./types";

/** Everything saved that today's screen needs, including the lesson to show if there already is one. */
export async function fetchToday(store: LessonStore, user: User, today: string) {
  const [existingLesson, streak, weights, history, progress, savedCategories, accessRequest, preReviewOn] = await Promise.all([
    store.getLesson(user.uid, today),
    store.getStreak(user.uid),
    store.getWeights(user.uid),
    store.getHistory(user.uid),
    store.getProgress(user.uid, today),
    store.getSelectedCategories(user.uid),
    store.getAccessRequest(user.uid),
    store.getPreReviewEnabled(user.uid),
  ]);
  // With auto generation off, a day without its own lesson shows the last one generated, with the normal quiz and streak.
  const fallbackDate = existingLesson ? null : pausedFallbackDate(accessRequest, history);
  const lesson = existingLesson ?? (fallbackDate ? await store.getLesson(user.uid, fallbackDate) : null);
  return {
    lesson,
    streak,
    weights,
    history,
    progress,
    preReviewOn,
    paused: !!fallbackDate,
    categories: savedCategories ?? CATEGORY_KEYS,
    /** A first-time reader picks topics before anything is generated. */
    needsCategories: !lesson && !savedCategories,
  };
}
