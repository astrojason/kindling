"use client";

import { useCardReview } from "@random-knowledge/shared/hooks/use-card-review";
import { MathText } from "@/components/lesson/MathText";
import { CATEGORIES } from "@/lib/categories";
import * as store from "@/lib/firestore";
import type { ReviewCard, ReviewRating } from "@/lib/types";

const RATINGS: { rating: ReviewRating; label: string; style: string }[] = [
  { rating: "again", label: "Again", style: "bg-rust-soft text-rust" },
  { rating: "hard", label: "Hard", style: "bg-accent-soft text-accent" },
  { rating: "good", label: "Good", style: "bg-correct text-success" },
  { rating: "easy", label: "Easy", style: "bg-accent text-accent-fg" },
];

/** Works through the due cards: think, show the answer, rate it. Each rating saves the card's new schedule and the points. */
export function ReviewSession({ uid, today, cards, onFinished }: { uid: string; today: string; cards: ReviewCard[]; onFinished?: () => void }) {
  const { card, position, total, revealed, reveal, saving, error, earned, rate } = useCardReview(store, { uid, today, cards, onFinished });

  if (!card) {
    return (
      <div className="py-10 text-center">
        <p className="mb-1 text-2xl font-extrabold text-fg-strong">All caught up</p>
        <p role="status" className="text-sm text-fg-muted">You reviewed {total} {total === 1 ? "card" : "cards"} and earned {earned} points.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-1 text-xs font-bold text-fg-muted">Card {position} of {total} · {CATEGORIES[card.category]}</p>
      <p className="mb-4 text-xl font-extrabold text-fg-strong"><MathText text={card.question} /></p>
      {!revealed ? (
        <button type="button" onClick={reveal} className="w-full rounded-button bg-accent py-3.5 text-base font-extrabold text-accent-fg">Show answer</button>
      ) : (
        <>
          <p className="mb-2 rounded-button border-2 border-success bg-correct px-3.5 py-3 text-[15px] font-bold text-fg-strong"><MathText text={card.options[card.correctIndex]} /></p>
          <p className="mb-4 text-sm italic leading-relaxed text-fg-muted"><MathText text={card.explanation} /></p>
          <p className="mb-2 text-xs font-bold text-fg-muted">How well did you know it?</p>
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map(({ rating, label, style }) => (
              <button key={rating} type="button" disabled={saving !== null} onClick={() => void rate(rating)}
                className={`rounded-button py-3 text-sm font-extrabold disabled:opacity-60 ${style}`}>
                {saving === rating ? "Saving…" : label}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <pre role="alert" className="mt-3 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{error}</pre>}
    </div>
  );
}
