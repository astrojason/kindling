import { useRef, useState } from "react";
import { nowMs } from "../clock";
import type { createFirestoreApi } from "../firestore";
import { baseDate } from "../lesson-plan";
import { gameXp } from "../xp";

const MAX_SECONDS = 300;

export type GameStore = Pick<ReturnType<typeof createFirestoreApi>, "addStats" | "markGamePlayed">;

/** The bonus mini-game after a lesson: play once, then points and time are saved with visible progress and errors. */
export function useGameResult(store: GameStore, { uid, date, played, onPlayed }: { uid: string; date: string; played: boolean; onPlayed: () => void }) {
  const [phase, setPhase] = useState<"idle" | "playing" | "saving" | "done">(played ? "done" : "idle");
  const [earned, setEarned] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef(0);

  function start() {
    startedAt.current = nowMs();
    setPhase("playing");
  }

  async function finish(misses: number) {
    const xp = gameXp(misses);
    const seconds = Math.min(Math.round((nowMs() - startedAt.current) / 1000), MAX_SECONDS);
    setPhase("saving");
    setError(null);
    try {
      await store.addStats(uid, baseDate(date), { xp, seconds });
      await store.markGamePlayed(uid, date);
      setEarned(xp);
      setPhase("done");
      onPlayed();
    } catch (err) {
      console.error("Failed to save the mini-game result:", err);
      setError(err instanceof Error ? err.message : "Could not save your game result.");
      setPhase("playing");
    }
  }

  const result = earned !== null ? `Nice! +${earned} points` : "You played today’s game.";
  return { phase, error, result, start, finish };
}
