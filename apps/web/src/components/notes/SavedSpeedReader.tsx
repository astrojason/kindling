"use client";

import { getSpeedReadWpm } from "@/lib/firestore";
import { useLoad } from "@/lib/useLoad";
import { SpeedReader } from "./SpeedReader";

/** The speed reader at the speed saved in settings, read afresh each time it opens. */
export function SavedSpeedReader({ uid, text, onClose }: { uid: string; text: string; onClose: () => void }) {
  const saved = useLoad(`speed-read-${uid}`, () => getSpeedReadWpm(uid));
  return <SpeedReader text={text} onClose={onClose} saved={saved} />;
}
