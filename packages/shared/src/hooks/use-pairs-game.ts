import { useMemo, useState } from "react";
import { shuffleSeeded } from "../games";
import type { MatchPair } from "../types";

export type PairState = "done" | "selected" | "wrong" | "idle";

/** Match terms to meanings: pick one of each; a wrong pair flashes and counts as a miss. */
export function usePairsGame(pairs: MatchPair[], seed: string, onFinish: (misses: number) => void) {
  const meanings = useMemo(() => shuffleSeeded(pairs.map((p) => p.meaning), seed), [pairs, seed]);
  const [term, setTerm] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);

  function match(picked: string) {
    const next = [...matched, picked];
    setMatched(next);
    setTerm(null);
    setWrong(null);
    if (next.length === pairs.length) onFinish(misses);
  }

  function pickMeaning(meaning: string) {
    if (!term) return;
    if (pairs.find((p) => p.term === term)!.meaning === meaning) {
      match(term);
      return;
    }
    setMisses(misses + 1);
    setWrong(meaning);
  }

  function pickTerm(next: string) {
    setTerm(next);
    setWrong(null);
  }

  const termState = (value: string): PairState => (matched.includes(value) ? "done" : term === value ? "selected" : "idle");
  const meaningState = (value: string): PairState => {
    if (matched.includes(pairs.find((p) => p.meaning === value)!.term)) return "done";
    return wrong === value ? "wrong" : "idle";
  };
  const summary = `${matched.length} of ${pairs.length} matched${misses ? ` · ${misses} ${misses === 1 ? "miss" : "misses"}` : ""}`;

  return { meanings, hasTerm: !!term, pickTerm, pickMeaning, termState, meaningState, summary };
}
