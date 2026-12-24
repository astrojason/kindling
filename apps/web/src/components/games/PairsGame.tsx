"use client";

import { usePairsGame, type PairState } from "@random-knowledge/shared/hooks/use-pairs-game";
import { MathText } from "@/components/lesson/MathText";
import type { MatchPair } from "@/lib/types";

const TERM_STYLES: Record<PairState, string> = {
  done: "border-success bg-correct text-fg",
  selected: "border-accent bg-accent-soft text-accent",
  wrong: "border-rust bg-incorrect text-fg",
  idle: "border-border bg-surface-raised text-fg-strong",
};
const MEANING_STYLES: Record<PairState, string> = { ...TERM_STYLES, idle: "border-border bg-surface-raised text-fg" };

/** Match 4 terms to their meanings: pick one of each; a wrong pair flashes and counts as a miss. */
export function PairsGame({ pairs, seed, onFinish }: { pairs: MatchPair[]; seed: string; onFinish: (misses: number) => void }) {
  const { meanings, hasTerm, pickTerm, pickMeaning, termState, meaningState, summary } = usePairsGame(pairs, seed, onFinish);

  const base = "w-full rounded-button border-2 px-3.5 py-3 text-left text-sm font-bold transition-colors";
  return (
    <div>
      <p className="mb-3 text-sm text-fg-muted">Tap a term, then its meaning.</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          {pairs.map((p) => (
            <button key={p.term} type="button" disabled={termState(p.term) === "done"} onClick={() => pickTerm(p.term)} className={`${base} ${TERM_STYLES[termState(p.term)]}`}>
              <MathText text={p.term} />
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {meanings.map((m) => (
            <button key={m} type="button" disabled={meaningState(m) === "done" || !hasTerm} onClick={() => pickMeaning(m)} className={`${base} ${MEANING_STYLES[meaningState(m)]}`}>
              <MathText text={m} />
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="mt-3 text-xs text-fg-muted">{summary}</p>
    </div>
  );
}
