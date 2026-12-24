import { useCallback, useRef, useState } from "react";
import { planItem, type PlanItem } from "../lesson-plan";
import type { Lesson } from "../types";
import { preparePlan } from "./prepare-plan";
import type { LessonPlatform, PlanContext } from "./types";

/** Today's plan of lessons, and the lessons already in hand. */
export function useLessonPlan(platform: LessonPlatform) {
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const lessons = useRef(new Map<string, Lesson>());
  const context = useRef<PlanContext | null>(null);
  const runs = useRef(0);

  const prepare = useCallback((today: string) => {
    const current = context.current;
    const first = lessons.current.get(today);
    if (!current || !first || current.paused) return;
    const id = ++runs.current;
    void preparePlan({ platform, context: current, today, lessons: lessons.current, setPlan, isCurrent: () => runs.current === id }, first);
  }, [platform]);

  /** Starts the day's plan from its first lesson and makes the rest ready in the background. */
  const start = useCallback((today: string, first: Lesson, done: boolean, next: PlanContext) => {
    lessons.current = new Map([[today, first]]);
    context.current = next;
    setPlan([planItem(1, today, first, done)]);
    prepare(today);
  }, [prepare]);

  const markDone = useCallback((key: string) => setPlan((items) => items.map((item) => (item.key === key ? { ...item, done: true } : item))), []);
  const lessonFor = useCallback((key: string) => lessons.current.get(key), []);
  const preReviewOn = useCallback(() => context.current?.preReviewOn ?? false, []);

  return { plan, start, prepare, markDone, lessonFor, preReviewOn };
}
