import type { User } from "firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { CATEGORY_KEYS, type CategoryKey } from "../categories";
import { todayStr } from "../date";
import { updatedHistory } from "../lesson-plan";
import type { StreakData } from "../types";
import { fetchToday } from "./fetch-today";
import { createDailyLesson } from "./generate";
import { errorMessageFor, type LessonPlatform } from "./types";
import { useDateRefresh } from "./use-date-refresh";
import { useLessonPlan } from "./use-lesson-plan";
import { useLessonView } from "./use-lesson-view";
import { usePreferences } from "./use-preferences";
import { useQuizSave } from "./use-quiz-save";
import { useRewards } from "./use-rewards";

/** The pieces of state the daily lesson is made of. */
function useLessonParts(platform: LessonPlatform, user: User | null) {
  const busy = useRef(false);
  const view = useLessonView();
  const planner = useLessonPlan(platform);
  const preferences = usePreferences(platform.store, user);
  const rewards = useRewards(platform.store, view.phase);
  const [date, setDate] = useState(todayStr());
  /** The lesson being read: today's first lesson, or a later one of today's plan (see lesson-plan). */
  const [lessonKey, setLessonKey] = useState(todayStr());
  const [streak, setStreak] = useState<StreakData>({ streak: 0, longest: 0, lastDate: null });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fail = useCallback((context: string, err: unknown, fallback: string) => {
    console.error(context, err);
    setErrorMessage(errorMessageFor(err, fallback));
    view.setPhase("error");
  }, [view.setPhase]);

  return { platform, user, busy, view, planner, preferences, rewards, date, setDate, lessonKey, setLessonKey, streak, setStreak, errorMessage, setErrorMessage, fail };
}

type Parts = ReturnType<typeof useLessonParts>;

/** (Re)loads today: the saved lesson, or a new one generated for it. */
function useLoadToday(parts: Parts) {
  const { platform, user, busy, setDate, setStreak, setLessonKey, setErrorMessage, fail } = parts;
  const { setPhase, setLesson, showLesson } = parts.view;
  const { start } = parts.planner;
  const { setWeights, setSelectedCategories } = parts.preferences;

  return useCallback(async () => {
    if (!user || busy.current) return;
    busy.current = true;
    setPhase("loading");
    setErrorMessage(null);
    const today = todayStr();
    setDate(today);
    try {
      const saved = await fetchToday(platform.store, user, today);
      setStreak(saved.streak);
      setWeights(saved.weights);
      setSelectedCategories(saved.categories);
      setLesson(saved.lesson);
      if (saved.needsCategories) {
        setPhase("categories");
        return;
      }
      if (!saved.lesson) setPhase("generating");
      const current = saved.lesson ?? (await createDailyLesson(platform, user, today, saved)).lesson;
      showLesson(current, saved.progress, saved.preReviewOn);
      setLessonKey(today);
      start(today, current, !!saved.progress?.done, { ...saved, user, history: updatedHistory(saved.history, current, saved.lesson, today) });
    } catch (err) {
      fail("useDailyLesson load failed:", err, "Something went wrong.");
    } finally {
      busy.current = false;
    }
  }, [platform, user, busy, setDate, setStreak, setLessonKey, setErrorMessage, fail, setPhase, setLesson, showLesson, start, setWeights, setSelectedCategories]);
}

/** Opens one of today's prepared lessons (its saved result if already finished). */
function useOpenLesson({ platform, user, busy, view, planner, rewards, setLessonKey, setErrorMessage, fail }: Parts) {
  return async (key: string) => {
    const next = planner.lessonFor(key);
    if (!user || !next || busy.current) return;
    try {
      const saved = await platform.store.getProgress(user.uid, key);
      rewards.restartSession(!!saved?.done);
      setLessonKey(key);
      setErrorMessage(null);
      view.showLesson(next, saved, planner.preReviewOn());
    } catch (err) {
      fail("Failed to open the lesson:", err, "Could not open this lesson.");
    }
  };
}

export function useDailyLesson(platform: LessonPlatform, user: User | null) {
  const parts = useLessonParts(platform, user);
  const { busy, view, planner, preferences, rewards, date, lessonKey, streak, errorMessage, setErrorMessage } = parts;
  const load = useLoadToday(parts);
  const openLesson = useOpenLesson(parts);
  const nextQuestion = useQuizSave(parts);

  useEffect(() => {
    // A remote-data fetch keyed off the signed-in user, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  useEffect(() => {
    if (user) platform.registerDevice?.(user.uid).catch((err) => setErrorMessage(errorMessageFor(err, "Failed to register for push notifications")));
  }, [platform, user, setErrorMessage]);

  useDateRefresh(platform, { date, phase: view.phase, busy, load });

  /** Re-checks the daily goal and prepares any extra lessons it now calls for (e.g. after raising the goal in Profile). */
  function refreshPlan() {
    if (user && !busy.current) planner.prepare(date);
  }

  async function saveCategories(categories: CategoryKey[]) {
    await preferences.persistCategories(categories);
    if (view.phase === "categories") await load();
  }

  return {
    phase: view.phase,
    date,
    lesson: view.lesson,
    streak,
    weights: preferences.weights,
    selectedCategories: preferences.selectedCategories,
    progress: view.progress,
    quiz: view.quiz,
    preReview: view.preReview,
    errorMessage,
    rewardError: rewards.rewardError,
    earnedXp: rewards.earnedXp,
    categoryKeys: CATEGORY_KEYS,
    lessonKey,
    plan: planner.plan,
    actions: { retry: load, openLesson, retryPlan: refreshPlan, ...view.steps, nextQuestion, adjustWeight: preferences.adjustWeight, saveCategories },
  };
}
