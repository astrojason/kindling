import { useRef, useState } from "react";
import { nowMs } from "../clock";
import type { createFirestoreApi } from "../firestore";
import { rateCard } from "../srs";
import type { ReviewCard, ReviewRating } from "../types";
import { reviewXp } from "../xp";

const MAX_CARD_SECONDS = 120;

export type ReviewStore = Pick<ReturnType<typeof createFirestoreApi>, "saveReviewCard" | "addStats">;

/** Working through the due cards: think, show the answer, rate it. Each rating saves the card's new schedule and the points. */
export function useCardReview(store: ReviewStore, { uid, today, cards, onFinished }: { uid: string; today: string; cards: ReviewCard[]; onFinished?: () => void }) {
  // The day's picks can be recalculated while this is open, so the session keeps the ones it started with.
  const [queue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState<ReviewRating | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [earned, setEarned] = useState(0);
  const shownAt = useRef(nowMs());
  const card = queue[index];

  async function record(rating: ReviewRating) {
    const seconds = Math.min(Math.round((nowMs() - shownAt.current) / 1000), MAX_CARD_SECONDS);
    const xp = reviewXp(rating);
    await store.saveReviewCard(uid, rateCard(card, rating, today));
    await store.addStats(uid, today, { xp, seconds });
    return xp;
  }

  function next(xp: number) {
    setEarned((total) => total + xp);
    setRevealed(false);
    shownAt.current = nowMs();
    setIndex(index + 1);
    if (index + 1 >= queue.length) onFinished?.();
  }

  async function rate(rating: ReviewRating) {
    setSaving(rating);
    setError(null);
    try {
      next(await record(rating));
    } catch (err) {
      console.error("Failed to save the review rating:", err);
      setError(err instanceof Error ? err.message : "Could not save your rating.");
    } finally {
      setSaving(null);
    }
  }

  return { card, position: index + 1, total: queue.length, revealed, reveal: () => setRevealed(true), saving, error, earned, rate };
}
