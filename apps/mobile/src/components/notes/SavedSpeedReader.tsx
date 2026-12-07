import { useEffect, useState } from "react";
import { getSpeedReadWpm } from "../../lib/firestore";
import { SpeedReader, type SavedSpeed } from "./SpeedReader";

/** The speed reader at the speed saved in settings, read afresh each time it opens. */
export function SavedSpeedReader({ uid, text, onClose }: { uid: string; text: string; onClose: () => void }) {
  const [saved, setSaved] = useState<SavedSpeed>({ loading: true, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    getSpeedReadWpm(uid)
      .then((data) => {
        if (!cancelled) setSaved({ loading: false, data, error: null });
      })
      .catch((err) => {
        console.error("Failed to load the reading speed", err);
        if (!cancelled) setSaved({ loading: false, data: null, error: err instanceof Error ? err.message : String(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  return <SpeedReader text={text} onClose={onClose} saved={saved} />;
}
