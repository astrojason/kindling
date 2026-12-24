"use client";

import type { GameViewProps } from "@random-knowledge/shared/view-props";
import { useGameResult } from "@random-knowledge/shared/hooks/use-game-result";
import { OrderGame } from "@/components/games/OrderGame";
import { PairsGame } from "@/components/games/PairsGame";
import { TrueFalseGame } from "@/components/games/TrueFalseGame";
import * as store from "@/lib/firestore";
import type { Game } from "@/lib/games";

const TITLES: Record<Game["kind"], string> = { pairs: "Match pairs", order: "Put in order", trueFalse: "True or false" };

/** The bonus mini-game after a lesson: play once, then points and time are saved with visible progress and errors. */
export function GameView({ uid, date, game, played, onPlayed }: GameViewProps) {
  const { phase, error, result, start, finish } = useGameResult(store, { uid, date, played, onPlayed });

  const seed = `${date}-${game.kind}`;
  return (
    <section aria-label="Bonus game" className="my-6 rounded-md bg-accent-soft p-5">
      <h2 className="mb-1 text-lg font-extrabold text-fg-strong">Bonus game: {TITLES[game.kind]}</h2>
      {phase === "idle" && (
        <>
          <p className="mb-3 text-sm text-fg-muted">A quick round for bonus points.</p>
          <button type="button" onClick={start} className="rounded-button bg-accent px-4 py-1.5 text-sm font-extrabold text-accent-fg">Play</button>
        </>
      )}
      {phase === "playing" && (
        <div className="mt-2">
          {game.kind === "pairs" && <PairsGame pairs={game.pairs} seed={seed} onFinish={finish} />}
          {game.kind === "order" && <OrderGame prompt={game.prompt} items={game.items} seed={seed} onFinish={finish} />}
          {game.kind === "trueFalse" && <TrueFalseGame statements={game.statements} onFinish={finish} />}
        </div>
      )}
      {phase === "saving" && <p role="status" className="text-sm font-bold text-fg-muted">Saving your points…</p>}
      {phase === "done" && (
        <p role="status" className="text-sm font-bold text-success">{result}</p>
      )}
      {error && <pre role="alert" className="mt-3 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{error}</pre>}
    </section>
  );
}
