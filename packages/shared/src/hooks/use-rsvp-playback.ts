import { useEffect, useState } from "react";

/** One-word-at-a-time playback: the current index, play/pause (restarting from the top at the end) and restart. */
export function useRsvpPlayback(wordCount: number, wpm: number, disabled: boolean) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = wordCount - 1;
  // Reaching the last word stops playback without an effect having to switch `playing` off.
  const isPlaying = playing && index < last;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), 60_000 / wpm);
    return () => clearTimeout(timer);
  }, [isPlaying, index, wpm]);

  function togglePlay() {
    if (wordCount === 0 || disabled) return;
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    if (index >= last) setIndex(0);
    setPlaying(true);
  }

  function restart() {
    setIndex(0);
    setPlaying(false);
  }

  const progress = last > 0 ? Math.round((index / last) * 100) : wordCount ? 100 : 0;
  return { index, isPlaying, progress, togglePlay, restart };
}
