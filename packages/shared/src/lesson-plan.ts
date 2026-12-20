import { estimateMinutes } from "./lesson-time";
import type { HistoryEntry, Lesson } from "./types";

/** Most lessons prepared for one day, however large the daily goal. */
export const MAX_PLAN_LESSONS = 5;

/** Storage key of a day's lesson: the first is keyed by the date alone (as it always was), later ones as `date~slot`. */
export function slotKey(date: string, slot: number): string {
  return slot <= 1 ? date : `${date}~${slot}`;
}

export function baseDate(key: string): string {
  return key.slice(0, 10);
}

export function slotOf(key: string): number {
  const suffix = key.slice(11);
  return suffix ? Number(suffix) || 1 : 1;
}

/** How many lessons cover the daily goal: the goal divided by a lesson's length, rounded up, between 1 and the cap. */
export function lessonsNeeded(goalMinutes: number, minutesPerLesson: number): number {
  if (minutesPerLesson <= 0) return MAX_PLAN_LESSONS;
  return Math.min(Math.max(Math.ceil(goalMinutes / minutesPerLesson), 1), MAX_PLAN_LESSONS);
}

/** One lesson in today's plan, as shown on the Today screen. */
export interface PlanItem {
  slot: number;
  key: string;
  status: "ready" | "queued" | "generating" | "error";
  done: boolean;
  title?: string;
  category?: import("./categories").CategoryKey;
  minutes?: number;
  error?: string;
}

/** Once the daily goal is met no new lesson is prepared: drop the plan entries still waiting and keep those already made. */
export function keepReady(items: PlanItem[]): PlanItem[] {
  return items.filter((item) => item.status === "ready");
}

export function planItem(slot: number, key: string, lesson: Lesson, done: boolean): PlanItem {
  return { slot, key, status: "ready", done, title: lesson.title, category: lesson.category, minutes: estimateMinutes(lesson) };
}

/** The plan with `needed` slots: waiting entries past that are dropped, ready ones are kept, missing ones are queued. */
export function withSlots(items: PlanItem[], today: string, needed: number): PlanItem[] {
  const queued = Array.from({ length: needed }, (_, i) => i + 1)
    .filter((slot) => !items.some((item) => item.slot === slot))
    .map((slot): PlanItem => ({ slot, key: slotKey(today, slot), status: "queued", done: false }));
  return [...items.filter((item) => item.slot <= needed || item.status === "ready"), ...queued].sort((a, b) => a.slot - b.slot);
}

/** History as of now: a freshly generated first lesson was just appended to it, a saved one already was. */
export function updatedHistory(history: HistoryEntry[], lesson: Lesson, saved: Lesson | null, today: string): HistoryEntry[] {
  if (saved || history.some((entry) => entry.date === today)) return history;
  return [...history, { date: today, category: lesson.category, title: lesson.title }].slice(-60);
}

/** The short status shown beside a plan lesson: its length when ready, "Done", or where preparing it stands. */
export function planRowStatus(item: PlanItem): string {
  if (item.status === "ready") return item.done ? "Done" : `${item.minutes} min`;
  if (item.status === "error") return "Failed";
  return item.status === "generating" ? "Preparing…" : "Queued";
}
