import { dailyReview } from "./daily-review";
import type { Note } from "./notes";
import { upcomingNotes } from "./notes-view";
import { reviewSummary } from "./review-summary";
import type { ReviewCard } from "./types";

/** What waits for review on the Today screen: the counts, the notes due now and the ones coming up. */
export function todaySummary({ cards: loadedCards, notes, notesError, now = new Date() }: { cards: ReviewCard[] | undefined; notes: Note[] | null; notesError: string | null; now?: Date }) {
  const cards = loadedCards ?? [];
  const known = notes ?? [];
  const today = dailyReview({ cards, notes: known, now });
  const reviewCounts = { dueCards: today.cards.length, totalCards: cards.length, dueNotes: today.notes.length, totalNotes: known.length, limitReached: today.limitReached };
  const review = loadedCards ? reviewSummary(reviewCounts) : null;
  // "Nothing due" is only judged once the notes have loaded (or failed), so it never flashes while they are still coming.
  const reviewReady = !!loadedCards && !!(notes || notesError);
  return {
    reviewCounts,
    review,
    reviewReady,
    dueCount: review?.count ?? 0,
    dueToday: reviewReady ? today.notes : [],
    upcoming: upcomingNotes(known, now).slice(0, 8),
  };
}
