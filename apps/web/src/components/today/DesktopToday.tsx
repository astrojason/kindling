import { PendingBanner } from "@/components/admin/PendingBanner";
import { DesktopHeader, DesktopHero, DesktopPlanStrip, DesktopReviewColumns } from "@/components/today/DesktopTodaySections";
import type { PlanItem } from "@/lib/lesson-plan";
import type { Note } from "@random-knowledge/shared/notes";
import type { StatsData } from "@/lib/types";

/**
 * The Today screen on a desktop: a header bar, the next lesson as a full-width hero beside the daily goal, today's plan
 * as a strip, and review, notes to recall and what is coming up in three columns. Hidden on a phone (see `TodayHome`).
 */
export function DesktopToday({
  date, plan, streakCount, stats, reviewCount, reviewHint, due, upcoming, notesError, now, onStart, onOpen, onRetry,
}: {
  date: string;
  plan: PlanItem[];
  streakCount: number;
  stats: StatsData | null;
  reviewCount: number | null;
  reviewHint: string;
  due: Note[];
  upcoming: Note[];
  notesError: string | null;
  now: Date;
  onStart: () => void;
  onOpen: (key: string) => void;
  onRetry: () => void;
}) {
  const xp = stats?.xp ?? 0;
  const next = plan.find((item) => item.status === "ready" && !item.done);

  return (
    <div className="hidden min-h-screen flex-col lg:flex">
      <DesktopHeader date={date} streakCount={streakCount} xp={xp} />

      <PendingBanner strip />

      <DesktopHero plan={plan} next={next} stats={stats} date={date} onStart={onStart} onRetry={onRetry} />

      <DesktopPlanStrip plan={plan} next={next} onOpen={onOpen} />

      <DesktopReviewColumns reviewCount={reviewCount} reviewHint={reviewHint} due={due} upcoming={upcoming} notesError={notesError} now={now} />
    </div>
  );
}
