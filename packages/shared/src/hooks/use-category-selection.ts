import { useState } from "react";
import type { CategoryKey } from "../categories";

/** The ticked categories of the picker, and saving them with progress and the full error. */
export function useCategorySelection(initial: CategoryKey[], onSave: (categories: CategoryKey[]) => Promise<void>) {
  const [selected, setSelected] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (saving || !selected.length) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your categories. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return { selected, setSelected, saving, error, save };
}
