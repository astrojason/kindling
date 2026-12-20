import { RATING_LABELS } from "@random-knowledge/shared/session-protocol";

/** Asks how well the note was recalled; `rating` is the chosen one, or the coach's suggestion until one is chosen. */
export function RatingPanel({ rating, saving, onChoose, onSave }: { rating: number | null; saving: boolean; onChoose: (rating: number) => void; onSave: (rating: number) => void }) {
  return (
              <div className="mt-5 space-y-3 rounded-sm border border-border p-3.5">
          <p className="text-sm font-bold text-fg-strong">How well did you recall it?</p>
          <div className="flex flex-wrap gap-2">
            {RATING_LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-label={`Rate ${i + 1} ${label}`}
                aria-pressed={rating === i + 1}
                onClick={() => onChoose(i + 1)}
                className={`rounded-button px-3 py-1 text-xs font-bold ${rating === i + 1 ? "bg-accent text-accent-fg" : "border border-border text-fg-muted hover:border-accent"}`}
              >
                {i + 1} · {label}
              </button>
            ))}
          </div>
          <button type="button" disabled={saving || rating === null} onClick={() => rating !== null && onSave(rating)} className="rounded-button bg-accent px-4 py-1.5 text-sm font-extrabold text-accent-fg hover:opacity-85 disabled:opacity-50">
            {saving ? "Saving…" : "Save rating"}
          </button>
        </div>

  );
}
