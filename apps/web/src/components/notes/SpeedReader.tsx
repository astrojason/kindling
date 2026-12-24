"use client";

import { useEffect, useMemo, useState } from "react";
import { useRsvpPlayback } from "@random-knowledge/shared/hooks/use-rsvp-playback";
import { DEFAULT_WPM, focalIndex, stepWpm, tokenize } from "@random-knowledge/shared/rsvp";

const controlClass = "rounded-button border-2 border-border px-3 py-3 text-xs font-bold uppercase tracking-wide text-fg-muted hover:border-accent";

export type SavedSpeed = { loading: boolean; data: number | null; error: string | null };

/** RSVP reader, full screen on a phone and a dialog over the faded app from `lg`: one word at a time with the focal letter highlighted. Space plays, R restarts, Esc closes. */
export function SpeedReader({ text, onClose, saved }: { text: string; onClose: () => void; saved?: SavedSpeed }) {
  const words = useMemo(() => tokenize(text), [text]);
  // The saved speed, until − or + changes it for this reading.
  const [chosen, setChosen] = useState<number | null>(null);
  const wpm = chosen ?? saved?.data ?? DEFAULT_WPM;
  const loading = saved?.loading ?? false;
  const { index, isPlaying, progress, togglePlay, restart } = useRsvpPlayback(words.length, wpm, loading);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "r" || e.key === "R") restart();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const word = words[index] ?? "";
  const focal = focalIndex(word);

  return (
    <div className="fixed inset-0 z-50 flex lg:items-center lg:justify-center lg:bg-black/60 lg:p-8">
    <div role="dialog" aria-modal="true" aria-label="Speed reader" className="flex h-full w-full flex-col bg-bg lg:h-[32rem] lg:max-h-full lg:max-w-3xl lg:rounded-md lg:shadow-lg">
      <div className="flex items-center justify-between px-5 pt-6 text-xs font-bold uppercase tracking-wide text-fg-muted">
        <span>{loading ? "Loading your speed…" : `Reading at ${wpm} WPM`}</span>
        <button type="button" onClick={onClose} aria-label="close" className="hover:text-fg">✕ close</button>
      </div>

      {saved?.error && <pre role="alert" className="mx-5 mt-3 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">Could not load your saved speed, so this is {DEFAULT_WPM} WPM: {saved.error}</pre>}

      <div className="flex flex-1 items-center justify-center px-5">
        {words.length === 0 ? (
          <p className="text-fg-muted">Nothing to read.</p>
        ) : (
          <div data-testid="rsvp-word" aria-live="off" className="grid w-full max-w-[900px] grid-cols-[1fr_auto_1fr] text-4xl leading-none text-fg-strong md:text-6xl">
            <span className="text-right">{word.slice(0, focal)}</span>
            <span className="text-accent">{word[focal]}</span>
            <span className="text-left">{word.slice(focal + 1)}</span>
          </div>
        )}
      </div>

      <div className="px-5 pb-8">
        <progress value={progress} max={100} aria-label="Progress" className="h-1 w-full accent-accent" />
        <p className="mt-2 text-xs text-fg-muted">{progress}%</p>
        <div className="mt-5 flex items-center gap-3">
          <button type="button" onClick={restart} aria-label="restart" className={controlClass}>⏮</button>
          <button type="button" onClick={togglePlay} disabled={loading} aria-label={isPlaying ? "pause" : "play"} className="flex-1 rounded-button border-2 border-accent px-5 py-3 text-xs font-extrabold uppercase tracking-wide text-accent hover:bg-accent-soft md:flex-none">
            {isPlaying ? "❚❚ pause" : "▶ play"}
          </button>
          <button type="button" onClick={() => setChosen(stepWpm(wpm, -1))} aria-label="slower" className={controlClass}>−</button>
          <button type="button" onClick={() => setChosen(stepWpm(wpm, 1))} aria-label="faster" className={controlClass}>+</button>
        </div>
        <p className="mt-3 text-xs text-fg-muted">Space = play/pause · R = restart · Esc = close</p>
      </div>
    </div>
    </div>
  );
}
