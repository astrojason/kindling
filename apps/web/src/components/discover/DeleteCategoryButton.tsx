"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { requestJson } from "@/lib/api-client";

/** Deletes one of the user's categories in their articles library, after a confirmation; the articles themselves stay. */
export function DeleteCategoryButton({ category, getToken, onDeleted }: { category: string; getToken: () => Promise<string>; onDeleted: (category: string) => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await requestJson("/api/discover/delete-category", await getToken(), { method: "POST", body: JSON.stringify({ name: category }) });
      toast(`Deleted the category “${category}”. Its articles are still in your library.`);
      setOpen(false);
      onDeleted(category);
    } catch (err) {
      console.error("Failed to delete a category", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => { setError(null); setOpen(true); }} className="rounded-button border-2 border-border px-3 py-1.5 text-sm font-extrabold text-fg-muted hover:border-rust hover:text-rust">
        Delete category
      </button>
      {open && (
        <ConfirmDialog
          title="Delete this category?"
          message={`The category “${category}” will be deleted from your articles library (articles.astrojason.com) and taken off every article in it. The articles stay. This can't be undone.`}
          confirmLabel={`Delete ${category}`}
          busy={busy}
          busyLabel="Deleting…"
          error={error}
          onConfirm={() => void remove()}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
}
