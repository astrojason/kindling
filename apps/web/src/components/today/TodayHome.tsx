"use client";

import { todaySummary } from "@random-knowledge/shared/today-summary";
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
  const { reviewCounts, review, reviewReady, dueCount, dueToday, upcoming } = todaySummary({ cards: progress.data?.cards, notes, notesError, now });
  return (
    <>
    <DesktopToday
      date={date} plan={plan} streakCount={streakCount} stats={progress.data?.stats ?? null}
      reviewCount={reviewReady ? dueCount : null} reviewHint={review?.hint ?? ""}
      due={dueToday} upcoming={upcoming} notesError={notesError}
      now={now} onStart={onStart} onOpen={onOpen} onRetry={onRetry}
    />
    <PhoneToday
      date={date} plan={plan} streakCount={streakCount} progress={progress} notesLoaded={!!(notes || notesError)} reviewCounts={reviewCounts}
      dueToday={dueToday} notesError={notesError} onStart={onStart} onOpen={onOpen} onRetry={onRetry}
    />
    </>
  );
}
