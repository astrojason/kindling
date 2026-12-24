import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../types";
import { lessonXp } from "../xp";
import { errorMessageFor, type LessonStore, type Phase } from "./types";

const MAX_LESSON_SECONDS = 20 * 60;

/** Points, learning time and review cards for a finished lesson. */
export function useRewards(store: LessonStore, phase: Phase) {
  const sessionStart = useRef<number | null>(null);
  /** Set when the points or review cards could not be saved; the lesson and streak are already saved. */
  const [rewardError, setRewardError] = useState<string | null>(null);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);

  useEffect(() => {
    if ((phase === "prereview" || phase === "lesson" || phase === "quiz") && sessionStart.current === null) sessionStart.current = Date.now();
  }, [phase]);

  /** A failure is shown on the results screen, never swallowed. */
  async function saveRewards(uid: string, lesson: Lesson, { date, lessonKey, correct }: { date: string; lessonKey: string; correct: number }) {
    const xp = lessonXp(correct);
    const seconds = Math.min(Math.round((Date.now() - (sessionStart.current ?? Date.now())) / 1000), MAX_LESSON_SECONDS);
    sessionStart.current = null;
    setRewardError(null);
    try {
      await store.addStats(uid, date, { xp, seconds });
      setEarnedXp(xp);
      await store.addReviewCards(uid, lesson, lessonKey);
    } catch (err) {
      console.error("Failed to save points and review cards:", err);
      setRewardError(errorMessageFor(err, "Your points and review cards could not be saved."));
    }
  }

  /** For switching lessons: the clock restarts here, because going between unread lessons does not change the phase. */
  function restartSession(done: boolean) {
    sessionStart.current = done ? null : Date.now();
    setRewardError(null);
    setEarnedXp(null);
  }

  return { rewardError, earnedXp, saveRewards, restartSession };
}
