import { useMemo, useState } from "react";
import { DEFAULT_WPM, focalIndex, stepWpm, tokenize } from "../rsvp";
import type { SavedSpeed } from "../view-props";
import { useRsvpPlayback } from "./use-rsvp-playback";

/** One word at a time with its focal letter: the words, the speed and the playback. */
export function useSpeedReader(text: string, saved: SavedSpeed | undefined) {
  const words = useMemo(() => tokenize(text), [text]);
  // The saved speed, until − or + changes it for this reading.
  const [chosen, setChosen] = useState<number | null>(null);
  const wpm = chosen ?? saved?.data ?? DEFAULT_WPM;
  const loading = saved?.loading ?? false;
  const playback = useRsvpPlayback(words.length, wpm, loading);
  const word = words[playback.index] ?? "";

  return {
    ...playback,
    empty: words.length === 0,
    wpm,
    loading,
    word,
    focal: focalIndex(word),
    slower: () => setChosen(stepWpm(wpm, -1)),
    faster: () => setChosen(stepWpm(wpm, 1)),
  };
}
