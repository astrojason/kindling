import { useState } from "react";
import type { CreateNoteInput } from "../notes";
import { validateNoteInput } from "../notes-input";

const EMPTY: CreateNoteInput = { title: "", tag: "", source_url: "", what_it_said: "", why_it_matters: "", application: "" };

/** The fields of a new or edited note. Saving shows progress and any failure in full. */
export function useNoteForm(initial: Partial<CreateNoteInput> | undefined, onSubmit: (input: CreateNoteInput) => Promise<void>) {
  const [values, setValues] = useState(() => ({ ...EMPTY, ...initial, source_url: initial?.source_url ?? "" }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof CreateNoteInput) => (value: string) => setValues((all) => ({ ...all, [field]: value }));

  async function submit() {
    const result = validateNoteInput(values);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSubmit(result.input);
    } catch (err) {
      console.error("Failed to save note", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return { values, set, busy, error, submit };
}
