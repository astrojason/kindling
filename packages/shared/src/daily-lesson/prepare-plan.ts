import type { Dispatch, SetStateAction } from "react";
import { estimateMinutes } from "../lesson-time";
import { keepReady, lessonsNeeded, planItem, slotKey, withSlots, type PlanItem } from "../lesson-plan";
import type { Lesson } from "../types";
import { goalReached } from "../xp";
import { createDailyLesson } from "./generate";
import { errorMessageFor, type LessonPlatform, type PlanContext } from "./types";

export interface PlanRun {
  platform: LessonPlatform;
  context: PlanContext;
  today: string;
  lessons: Map<string, Lesson>;
  setPlan: Dispatch<SetStateAction<PlanItem[]>>;
  /** False once a newer run has started. */
  isCurrent: () => boolean;
}

const updateItem = (run: PlanRun, key: string, change: (item: PlanItem) => PlanItem) =>
  run.setPlan((items) => items.map((item) => (item.key === key ? change(item) : item)));

async function goalMet({ platform, context, today }: PlanRun) {
  return goalReached(await platform.store.getStats(context.user.uid), today);
}

async function savedOrNewLesson({ platform, context }: PlanRun, key: string): Promise<Lesson> {
  const saved = await platform.store.getLesson(context.user.uid, key);
  if (saved) return saved;
  const created = await createDailyLesson(platform, context.user, key, context);
  context.history = created.history;
  return created.lesson;
}

/** Makes one slot ready. False when it failed, which stops the run. */
async function prepareSlot(run: PlanRun, slot: number): Promise<boolean> {
  const key = slotKey(run.today, slot);
  updateItem(run, key, (item) => ({ ...item, status: "generating", error: undefined }));
  try {
    const lesson = await savedOrNewLesson(run, key);
    const done = !!(await run.platform.store.getProgress(run.context.user.uid, key))?.done;
    run.lessons.set(key, lesson);
    updateItem(run, key, () => planItem(slot, key, lesson, done));
    return true;
  } catch (err) {
    console.error(`Preparing lesson ${slot} of today's plan failed:`, err);
    updateItem(run, key, (item) => ({ ...item, status: "error", error: errorMessageFor(err, "Could not prepare this lesson.") }));
    return false;
  }
}

async function fillSlots(run: PlanRun, needed: number) {
  for (let slot = 2; slot <= needed; slot++) {
    if (!run.isCurrent()) return;
    if (run.lessons.has(slotKey(run.today, slot))) continue;
    // The goal may have been met since the last lesson started (by finishing one): then stop making new ones.
    if (await goalMet(run)) {
      run.setPlan(keepReady);
      return;
    }
    if (!(await prepareSlot(run, slot))) return;
  }
}

/** Makes the plan's other lessons for today ready: enough to cover the daily goal, generated one after another in the background. */
export async function preparePlan(run: PlanRun, first: Lesson) {
  try {
    const stats = await run.platform.store.getStats(run.context.user.uid);
    if (goalReached(stats, run.today)) {
      run.setPlan(keepReady);
      return;
    }
    const needed = lessonsNeeded(stats.goalMinutes, estimateMinutes(first));
    run.setPlan((items) => withSlots(items, run.today, needed));
    await fillSlots(run, needed);
  } catch (err) {
    console.error("Planning today's lessons failed:", err);
    const error = errorMessageFor(err, "Could not plan today's lessons.");
    run.setPlan((items) => items.map((item) => (item.status === "ready" ? item : { ...item, status: "error", error })));
  }
}
