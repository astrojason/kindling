"use client";

import { dailyReview } from "@random-knowledge/shared/daily-review";
import type { Note } from "@random-knowledge/shared/notes";
import { DueNotes } from "@/components/review/DueNotes";
import { PastLessons } from "@/components/review/PastLessons";
import { ReviewSession } from "@/components/review/ReviewSession";
import { PANEL } from "@/components/share/PageFrame";
import { todayStr } from "@/lib/date";
import { reviewEmptyMessage } from "@/lib/review-empty";
import type { ReviewCard } from "@/lib/types";

/** Today's due quiz cards and notes, then the past lessons. */
export function ReviewColumns({ uid, cards, notes, notesError }: { uid: string; cards: ReviewCard[]; notes: Note[]; notesError: string | null }) {
  const review = dailyReview({ cards, notes });
  const empty = reviewEmptyMessage({ totalCards: cards.length, dueCards: review.cards.length, totalNotes: notes.length, dueNotes: review.notes.length, limitReached: review.limitReached });
  return (
    <div className="lg:flex lg:flex-1 lg:flex-col">
      <h1 className="mb-4 text-2xl font-extrabold text-fg-strong lg:hidden">Review</h1>
      <div className="flex flex-col lg:grid lg:flex-1 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch">
        {(review.notes.length > 0 || notesError) && <div className={`lg:order-2 ${PANEL}`}><DueNotes due={review.notes} error={notesError} /></div>}
        {review.cards.length > 0 && <div className={`lg:order-1 ${PANEL}`}><ReviewSession uid={uid} today={todayStr()} cards={review.cards} /></div>}
      </div>
      {empty && <p className={`py-6 text-center text-sm text-fg-muted ${PANEL}`}>{empty}</p>}
      <div className={`mt-6 border-t border-border pt-6 lg:mt-0 lg:border-t lg:pt-7 ${PANEL}`}>
        <PastLessons uid={uid} />
      </div>
    </div>
  );
}
