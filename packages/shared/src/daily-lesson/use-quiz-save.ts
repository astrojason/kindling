import type { User } from "firebase/auth";
import type { RefObject } from "react";
import type { DailyProgress, Lesson, StreakData } from "../types";
import type { LessonPlatform } from "./types";
import type { useLessonPlan } from "./use-lesson-plan";
import type { useLessonView } from "./use-lesson-view";
import type { useRewards } from "./use-rewards";

interface QuizSaveParts {
  platform: LessonPlatform;
  user: User | null;
  busy: RefObject<boolean>;
  view: ReturnType<typeof useLessonView>;
  planner: ReturnType<typeof useLessonPlan>;
  rewards: ReturnType<typeof useRewards>;
  date: string;
  lessonKey: string;
  setStreak: (streak: StreakData) => void;
  fail: (context: string, err: unknown, fallback: string) => void;
}

/** The quiz's "next" button: the next question, or saving the results after the last one. */
export function useQuizSave({ platform, user, busy, view, planner, rewards, date, lessonKey, setStreak, fail }: QuizSaveParts) {
  async function save(uid: string, lesson: Lesson) {
    const result: DailyProgress = { done: true, correct: view.quiz.correct, total: lesson.quiz.length, answers: view.quiz.answers };
    busy.current = true;
    try {
      const saved = await platform.store.completeDailyLesson(uid, lessonKey, result);
      setStreak(saved.streak);
      view.setProgress(saved.progress);
      planner.markDone(lessonKey);
      view.setPhase("done");
      // Only the save that actually recorded this completion earns points (a second device gets the saved result back instead).
      if (saved.progress === result) await rewards.saveRewards(uid, lesson, { date, lessonKey, correct: result.correct });
    } catch (err) {
      fail("Failed to save quiz results:", err, "Failed to save your results.");
    } finally {
      busy.current = false;
    }
  }

  return async () => {
    if (!user || !view.lesson || busy.current) return;
    if (view.advance()) await save(user.uid, view.lesson);
  };
}
