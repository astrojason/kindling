import { CATEGORIES } from "@/lib/categories";
import type { DailyProgress, Lesson } from "@/lib/types";

/** The quiz score, the points it earned, and any failure saving them. */
export function ResultsSummary({ lesson, progress, earnedXp, rewardError, size = "phone" }: { lesson: Lesson; progress: DailyProgress; earnedXp?: number | null; rewardError?: string | null; size?: "phone" | "desktop" }) {
  return (
    <>
      <p className={size === "desktop" ? "mb-2 text-5xl font-black leading-none text-fg-strong" : "mb-1.5 font-heading text-2xl font-extrabold text-fg-strong"}>
        {progress.correct} of {progress.total} today
      </p>
      {!!earnedXp && <p role="status" className="mb-2 text-sm font-extrabold text-accent">+{earnedXp} points</p>}
      {rewardError && <pre role="alert" className="mx-auto mb-3 max-w-full whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-left text-xs text-rust select-all">{rewardError}</pre>}
      <p className="mb-4 text-[13.5px] text-fg-muted">
        Today&apos;s topic: {CATEGORIES[lesson.category]}. Come back tomorrow for the next one.
      </p>
    </>
  );
}
