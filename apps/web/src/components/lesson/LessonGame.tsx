"use client";

import { useState } from "react";
import { GameView } from "@/components/games/GameView";
import { gameFor } from "@/lib/games";
import type { DailyProgress, Lesson } from "@/lib/types";

/** The bonus game after a finished lesson, when the lesson has one. */
export function LessonGame({ uid, lesson, date, progress }: { uid?: string; lesson: Lesson; date: string; progress: DailyProgress }) {
  const [played, setPlayed] = useState(!!progress.gamePlayed);
  const game = gameFor(lesson, date);
  if (!uid || !game) return null;
  return <GameView uid={uid} date={date} game={game} played={played} onPlayed={() => setPlayed(true)} />;
}
