"use client";

import { dailyReview } from "@random-knowledge/shared/daily-review";
import { upcomingNotes } from "@random-knowledge/shared/notes-view";
import { reviewSummary } from "@random-knowledge/shared/review-summary";
import { PhoneToday } from "@/components/today/PhoneToday";
import { DesktopToday } from "@/components/today/DesktopToday";
import { getStreakStatus } from "@/lib/streak";
import { useNotes } from "@/lib/useNotes";
import { useProgressData } from "@/lib/useProgressData";
import type { PlanItem } from "@/lib/lesson-plan";
import type { StreakData } from "@/lib/types";

/** The Today tab: greeting, streak and points, daily goal, today's lesson, review and shortcuts. */
export function TodayHome({
  uid, date, plan, streak, onStart, onOpen, onRetry,
}: {
  uid: string;
  date: string;
  plan: PlanItem[];
  streak: StreakData;
  onStart: () => void;
  onOpen: (key: string) => void;
  onRetry: () => void;
}) {
  const progress = useProgressData(uid);
  const { notes, error: notesError } = useNotes(uid);
  const now = new Date();
  const streakCount = getStreakStatus(streak, date).count;
  const reviewReady = !!progress.data && !!(notes || notesError);
  const today = dailyReview({ cards: progress.data?.cards ?? [], notes: notes ?? [], now });
  const reviewCounts = { dueCards: today.cards.length, totalCards: progress.data?.cards.length ?? 0, dueNotes: today.notes.length, totalNotes: notes?.length ?? 0, limitReached: today.limitReached };
  const review = progress.data ? reviewSummary(reviewCounts) : null;
  const dueToday = reviewReady ? today.notes : [];
  return (
    <>
    <DesktopToday
      date={date} plan={plan} streakCount={streakCount} stats={progress.data?.stats ?? null}
      reviewCount={reviewReady ? review?.count ?? 0 : null} reviewHint={review?.hint ?? ""}
      due={dueToday} upcoming={notes ? upcomingNotes(notes, now).slice(0, 8) : []} notesError={notesError}
      now={now} onStart={onStart} onOpen={onOpen} onRetry={onRetry}
    />
    <PhoneToday
      date={date} plan={plan} streakCount={streakCount} progress={progress} notesLoaded={!!(notes || notesError)} reviewCounts={reviewCounts}
      dueToday={dueToday} notesError={notesError} onStart={onStart} onOpen={onOpen} onRetry={onRetry}
    />
    </>
  );
}
