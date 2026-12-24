import { todaySummary } from "@random-knowledge/shared/today-summary";
import { useNotes } from "./useNotes";
import { useProgressData } from "./useProgressData";

/** What the Today tab shows about progress and review: stats, due notes, and the review count and hint. */
export function useTodayReview(uid: string, refreshKey: number) {
  const progress = useProgressData(uid, refreshKey);
  const { notes, error: notesError } = useNotes(uid);
  const summary = todaySummary({ cards: progress.data?.cards, notes, notesError });
  return { progress, stats: progress.data?.stats, notes, notesError, ...summary };
}
