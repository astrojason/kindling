import { useMemo, useState } from "react";
import { isOrderCorrect, shuffleSeeded } from "../games";

/** Tap the items in their correct order; a wrong tap resets the order and adds a miss. */
export function useOrderGame(items: string[], seed: string, onFinish: (misses: number) => void) {
  const shuffled = useMemo(() => shuffleSeeded(items, seed), [items, seed]);
  const [picked, setPicked] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [wrongTap, setWrongTap] = useState(false);

  function pick(item: string) {
    if (items[picked.length] !== item) {
      setMisses(misses + 1);
      setPicked([]);
      setWrongTap(true);
      return;
    }
    const next = [...picked, item];
    setWrongTap(false);
    setPicked(next);
    if (isOrderCorrect(next, items)) onFinish(misses);
  }

  /** The item's place in the order once tapped, or -1. */
  return { shuffled, position: (item: string) => picked.indexOf(item), pick, wrongTap };
}
