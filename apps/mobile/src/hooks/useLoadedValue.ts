import { useEffect, useRef, useState } from "react";

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** A saved value read once per `key`: undefined while loading, or with the full error when it could not be read. */
export function useLoadedValue<T>(key: string, load: () => Promise<T>, what: string) {
  const [loaded, setLoaded] = useState<{ value?: T; error?: string } | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let cancelled = false;
    loadRef.current()
      .then((value) => {
        if (!cancelled) setLoaded({ value });
      })
      .catch((err) => {
        console.error(`Failed to load ${what}`, err);
        if (!cancelled) setLoaded({ error: message(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, what]);

  return { loaded, setValue: (value: T) => setLoaded({ value }) };
}

/** Runs a save with its progress, its confirmation and its full error. */
export function useSave(what: string) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function save(write: () => Promise<unknown>, confirmation: string) {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      await write();
      setSaved(confirmation);
    } catch (err) {
      console.error(`Failed to save ${what}`, err);
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, saved, save, clearSaved: () => setSaved(null) };
}
