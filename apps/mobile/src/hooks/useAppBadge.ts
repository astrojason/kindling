import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";
import { dailyReview } from "@random-knowledge/shared/daily-review";
import type { Note } from "@random-knowledge/shared/notes";
import { getReviewCards } from "../lib/firestore";

/**
 * Keeps the app icon badge equal to what's waiting: today's unfinished lesson, plus today's reviews (due notes and
 * cards, up to the daily limit). Notes and the lesson are live; cards are re-read from Firestore each time, so
 * finishing a review on any tab still leaves the right number when the app is closed. `notes` is null until loaded.
 */
export function useAppBadge(uid: string, notes: Note[] | null, lessonPending: boolean, onError?: (msg: string) => void): void {
  const latest = useRef({ notes, lessonPending, onError });
  useEffect(() => {
    latest.current = { notes, lessonPending, onError };
  });

  useEffect(() => {
    let cancelled = false;
    async function sync() {
      const { notes: loaded, lessonPending: lesson } = latest.current;
      if (loaded === null) return;
      try {
        const review = dailyReview({ cards: await getReviewCards(uid), notes: loaded });
        if (!cancelled) await Notifications.setBadgeCountAsync(review.cards.length + review.notes.length + (lesson ? 1 : 0));
      } catch (err) {
        latest.current.onError?.(err instanceof Error ? err.message : "Failed to update the app badge");
      }
    }
    void sync();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") void sync();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [uid, notes, lessonPending]);
}
