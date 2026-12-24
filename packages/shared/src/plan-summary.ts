import type { PlanItem } from "./lesson-plan";

const isPreparing = (item: PlanItem) => item.status === "queued" || item.status === "generating";

/** The label of the plan's main button. */
function planCta(hasNext: boolean, doneCount: number, preparing: boolean): string {
  if (hasNext) return doneCount > 0 ? "Continue today’s plan" : "Start today’s plan";
  return preparing ? "Preparing your lessons…" : "Review today’s lessons";
}

/** What the plan cards on every screen size show about today's plan. */
export function planSummary(plan: PlanItem[]) {
  const next = plan.find((item) => item.status === "ready" && !item.done);
  const doneCount = plan.filter((item) => item.done).length;
  const failed = plan.some((item) => item.status === "error");
  const preparing = plan.some(isPreparing);
  return {
    next,
    doneCount,
    failed,
    preparing,
    allDone: !next && !preparing && !failed && plan.length > 0,
    totalMinutes: plan.reduce((sum, item) => sum + (item.minutes ?? 0), 0),
    ctaLabel: planCta(!!next, doneCount, preparing),
  };
}

/** After finishing `currentKey`: the next lesson ready to open, and whether another is still on its way. */
export function upNext(plan: PlanItem[], currentKey: string) {
  const rest = plan.filter((item) => !item.done && item.key !== currentKey);
  return { next: rest.find((item) => item.status === "ready"), waiting: rest.some(isPreparing) };
}

/** A lesson's title, or what to say while there is none. */
export function planItemTitle(item: PlanItem): string {
  return item.title ?? (item.status === "error" ? "Could not prepare this lesson" : "Getting this lesson ready");
}

/** How a lesson in the wide plan strip stands, for its status colour. */
export function planTone(item: PlanItem, isNext: boolean): "done" | "failed" | "next" | "waiting" {
  if (item.done) return "done";
  if (item.status === "error") return "failed";
  return isNext ? "next" : "waiting";
}
