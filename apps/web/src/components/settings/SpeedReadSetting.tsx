"use client";

import { useCallback, useState } from "react";
import { MAX_WPM, MIN_WPM } from "@random-knowledge/shared/rsvp";
import { useToast } from "@/components/Toast";
import { LoadState } from "@/components/share/PageFrame";
import { getSpeedReadWpm, setSpeedReadWpm } from "@/lib/firestore";
import { useLoad } from "@/lib/useLoad";

export function SpeedReadSetting({ uid }: { uid: string }) {
  const saved = useLoad(`speed-read-setting-${uid}`, () => getSpeedReadWpm(uid));
  return (
    <LoadState state={saved} notFound="Could not load this setting.">
      {(wpm) => <SpeedSlider uid={uid} initial={wpm} />}
    </LoadState>
  );
}

function isSpeed(wpm: number): boolean {
  return Number.isInteger(wpm) && wpm >= MIN_WPM && wpm <= MAX_WPM;
}

function SpeedSlider({ uid, initial }: { uid: string; initial: number }) {
  const [saved, setSaved] = useState(initial);
  // What the number box shows; it can be half typed, so the slider follows it only once it is a speed.
  const [draft, setDraft] = useState(String(initial));
  const wpm = isSpeed(Number(draft)) ? Number(draft) : saved;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const save = useCallback(async (next: number) => {
    setError(null);
    if (!isSpeed(next)) {
      setError(`Enter a whole number from ${MIN_WPM} to ${MAX_WPM}.`);
      return;
    }
    if (next === saved) return;
    setSaving(true);
    try {
      await setSpeedReadWpm(uid, next);
      setSaved(next);
      toast(`Speed reading set to ${next} WPM.`);
    } catch (err) {
      console.error("Failed to save the reading speed:", err);
      setError(err instanceof Error ? err.message : String(err));
      setDraft(String(saved));
    } finally {
      setSaving(false);
    }
  }, [uid, saved, toast]);

  // React's onChange fires on every step of a drag; the native `change` event fires once, when the thumb is let go.
  const onRelease = useCallback((input: HTMLInputElement) => {
    const commit = () => void save(Number(input.value));
    input.addEventListener("change", commit);
    return () => input.removeEventListener("change", commit);
  }, [save]);

  return (
    <div className="mt-6 text-sm text-fg">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">Speed reading speed</span>
        <span className="flex items-center gap-1.5">
          <input type="number" inputMode="numeric" aria-label="Words per minute" min={MIN_WPM} max={MAX_WPM} value={draft} disabled={saving} onChange={(e) => setDraft(e.target.value)} onBlur={() => void save(Number(draft))} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="w-20 rounded-sm border border-border bg-surface px-2 py-1 text-right font-extrabold tabular-nums text-accent" />
          <span className="text-xs text-fg-muted">WPM</span>
        </span>
      </div>
      <p className="text-xs text-fg-muted">Words per minute the speed reader starts at.</p>
      <div className="relative mt-2">
        <input ref={onRelease} type="range" aria-label="Speed reading speed" aria-valuetext={`${wpm} words per minute`} min={MIN_WPM} max={MAX_WPM} value={wpm} disabled={saving} onChange={(e) => setDraft(e.target.value)} className="w-full cursor-pointer accent-accent" />
        {saving && <span role="status" className="absolute inset-0 flex items-center justify-center bg-surface/80 text-xs font-bold text-fg-muted">Saving…</span>}
      </div>
      <div aria-hidden="true" className="flex justify-between text-xs text-fg-muted"><span>{MIN_WPM}</span><span>{MAX_WPM}</span></div>
      {error && <pre role="alert" className="mt-1.5 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{error}</pre>}
    </div>
  );
}
