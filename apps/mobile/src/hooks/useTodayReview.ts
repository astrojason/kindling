import { dailyReview } from "@random-knowledge/shared/daily-review";
import { reviewSummary } from "@random-knowledge/shared/review-summary";
import { useNotes } from "./useNotes";
import { useProgressData } from "./useProgressData";

/** What the Today tab shows about progress and review: stats, due notes, and the review count and hint. */
export function useTodayReview(uid: string, refreshKey: number) {
  const progress = useProgressData(uid, refreshKey);
  const { notes, error: notesError } = useNotes(uid);
  const today = dailyReview({ cards: progress.data?.cards ?? [], notes: notes ?? [] });
  const review = progress.data ? reviewSummary({ dueCards: today.cards.length, totalCards: progress.data.cards.length, dueNotes: today.notes.length, totalNotes: notes?.length ?? 0, limitReached: today.limitReached }) : null;
  return {
    progress,
    stats: progress.data?.stats,
    notes,
    notesError,
    review,
    dueToday: progress.data && notes ? today.notes : [],
    dueCount: review?.count ?? 0,
    // "Nothing due" is only judged once the notes have loaded (or failed), so it never flashes while they are still coming.
    reviewReady: !!progress.data && !!(notes || notesError),
  };
}
