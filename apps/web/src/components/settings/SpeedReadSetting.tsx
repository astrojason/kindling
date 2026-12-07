"use client";

import { useState } from "react";
import { MAX_WPM, MIN_WPM, WPM_STEP } from "@random-knowledge/shared/rsvp";
import { useToast } from "@/components/Toast";
import { fieldClass } from "@/components/form/field";
import { LoadState } from "@/components/share/PageFrame";
import { getSpeedReadWpm, setSpeedReadWpm } from "@/lib/firestore";
import { useLoad } from "@/lib/useLoad";

const SPEEDS = Array.from({ length: (MAX_WPM - MIN_WPM) / WPM_STEP + 1 }, (_, i) => MIN_WPM + i * WPM_STEP);

export function SpeedReadSetting({ uid }: { uid: string }) {
  const saved = useLoad(`speed-read-setting-${uid}`, () => getSpeedReadWpm(uid));
  return (
    <LoadState state={saved} notFound="Could not load this setting.">
      {(wpm) => <SpeedSelect uid={uid} initial={wpm} />}
    </LoadState>
  );
}

function SpeedSelect({ uid, initial }: { uid: string; initial: number }) {
  const [wpm, setWpm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function save(next: number) {
    setSaving(true);
    setError(null);
    try {
      await setSpeedReadWpm(uid, next);
      setWpm(next);
      toast(`Speed reading set to ${next} WPM.`);
    } catch (err) {
      console.error("Failed to save the reading speed:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-6">
      <label className="block text-sm text-fg">
        <span className="font-semibold">Speed reading speed</span>
        <span className="block text-xs text-fg-muted">Words per minute the speed reader starts at.</span>
        <span className="relative mt-1.5 block">
          <select aria-label="Speed reading speed" value={wpm} disabled={saving} onChange={(e) => void save(Number(e.target.value))} className={fieldClass}>
            {SPEEDS.map((speed) => <option key={speed} value={speed}>{speed} WPM</option>)}
          </select>
          {saving && <span role="status" className="absolute inset-0 flex items-center justify-center bg-surface/80 text-xs font-bold text-fg-muted">Saving…</span>}
        </span>
      </label>
      {error && <pre role="alert" className="mt-1.5 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{error}</pre>}
    </div>
  );
}
