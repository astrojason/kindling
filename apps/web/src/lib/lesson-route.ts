import { baseDate, type PlanItem } from "./lesson-plan";

/** What the Today screen shows for the `?lesson=` in its URL (see `DailyLesson`). */
export type LessonRoute =
  | { kind: "home" }
  | { kind: "show" }
  | { kind: "open"; key: string }
  | { kind: "past"; key: string }
  | { kind: "wait" }
  | { kind: "preparing" }
  | { kind: "failed"; error: string }
  | { kind: "missing" };

const DATE = /^\d{4}-\d{2}-\d{2}(~\d+)?$/;
const SETTLED = ["prereview", "lesson", "quiz", "done"];

/**
 * Today's lessons are linked as `/?lesson=<key>`: the open one is shown, another ready one is opened, a lesson from
 * another day goes to its saved page, and one that is still being made (or failed) says so.
 */
export function lessonRoute(param: string | null, today: { phase: string; date: string; plan: PlanItem[]; currentKey: string }): LessonRoute {
  if (param === null) return { kind: "home" };
  if (!DATE.test(param)) return { kind: "missing" };
  if (baseDate(param) !== today.date) return { kind: "past", key: param };
  if (!SETTLED.includes(today.phase)) return { kind: "wait" };
  if (param === today.currentKey) return { kind: "show" };
  const item = today.plan.find((entry) => entry.key === param);
  if (!item) return today.plan.some((entry) => entry.status === "queued" || entry.status === "generating") ? { kind: "preparing" } : { kind: "missing" };
  if (item.status === "error") return { kind: "failed", error: item.error ?? "This lesson could not be prepared." };
  if (item.status !== "ready") return { kind: "preparing" };
  return { kind: "open", key: param };
}

/** The link to one of today's lessons. */
export function lessonHref(key: string): string {
  return `/?lesson=${encodeURIComponent(key)}`;
}
