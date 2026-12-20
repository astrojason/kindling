import Link from "next/link";
import { PendingBanner } from "@/components/admin/PendingBanner";
import { DueNotes } from "@/components/review/DueNotes";
import { GoalCard } from "@/components/today/GoalCard";
import { PlanCard } from "@/components/today/PlanCard";
import { ReviewRow } from "@/components/today/ReviewRow";
import { StatChips } from "@/components/today/StatChips";
import { LoadingView } from "@/components/lesson/LoadingView";
import { SignOutButton } from "@/components/nav/SignOutButton";
import type { PlanItem } from "@/lib/lesson-plan";
import type { Note } from "@random-knowledge/shared/notes";
import type { ComponentProps } from "react";
import type { useProgressData } from "@/lib/useProgressData";

const tileClass = "flex flex-col items-start gap-1 rounded-md bg-surface p-4 text-left text-sm font-extrabold text-fg-strong shadow-sm";

/** The Today screen on a phone and narrow tablet. Hidden on a desktop (see `DesktopToday`). */
export function PhoneToday({ date, plan, streakCount, progress, notesLoaded, reviewCounts, dueToday, notesError, onStart, onOpen, onRetry }: {
  date: string;
  plan: PlanItem[];
  streakCount: number;
  progress: ReturnType<typeof useProgressData>;
  notesLoaded: boolean;
  reviewCounts: ComponentProps<typeof ReviewRow>;
  dueToday: Note[];
  notesError: string | null;
  onStart: () => void;
  onOpen: (key: string) => void;
  onRetry: () => void;
}) {
  return (
  <div className="flex flex-col gap-4 lg:hidden">
    <header className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-fg-muted">Ready for today&apos;s spark?</p>
        <h1 className="text-3xl font-extrabold leading-tight text-fg-strong">Kindling</h1>
      </div>
      <div className="flex items-center gap-2">
        <StatChips streakCount={streakCount} xp={progress.data?.stats.xp ?? 0} />
        <SignOutButton />
      </div>
    </header>

    <PendingBanner />

    {progress.loading && <LoadingView text="Loading your progress" />}
    {progress.error && <pre role="alert" className="whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{progress.error}</pre>}
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
        {progress.data && <GoalCard stats={progress.data.stats} date={date} />}

        <PlanCard plan={plan} onStart={onStart} onOpen={onOpen} onRetry={onRetry} />

      </div>
      <div className="flex flex-col gap-4">
        {/* Judge "nothing due" only once the notes have loaded (or failed), so it never flashes while they are still coming. */}
        {progress.data && notesLoaded && (
          <ReviewRow {...reviewCounts} />
        )}
        <DueNotes due={dueToday} error={notesError} />

        <section aria-label="Keep exploring">
          <h2 className="mb-3 text-lg font-extrabold text-fg-strong">Keep exploring</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/review" className={tileClass}>
              <span className="text-xs font-bold text-fg-muted">In Review</span>
              Previous lessons
            </Link>
            <Link href="/review" className={tileClass}>
              <span className="text-xs font-bold text-fg-muted">From friends</span>
              Saved
            </Link>
          </div>
        </section>
      </div>
    </div>
  </div>
  );
}
