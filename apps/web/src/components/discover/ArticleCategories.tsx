"use client";

import { useState } from "react";
import type { ArticleCategoriesProps } from "@random-knowledge/shared/view-props";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { requestJson } from "@/lib/api-client";

/** An article's categories as chips, each with a button that takes it off this article (after a confirmation). */
export function ArticleCategories({ articleId, title, categories, getToken, onRemoved }: ArticleCategoriesProps) {

  const toast = useToast();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(category: string) {
    setBusy(true);
    setError(null);
    try {
      await requestJson("/api/discover/remove-category", await getToken(), { method: "POST", body: JSON.stringify({ articleId, name: category }) });
      const notice = `Took “${category}” off “${title}”.`;
      toast(notice);
      setConfirming(null);
      onRemoved(category, notice);
    } catch (err) {
      console.error("Failed to take a category off an article", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (categories.length === 0) return null;
  return (
    <>
      {categories.map((category) => (
        <span key={category} className="inline-flex items-center gap-1 rounded-full border border-border py-0.5 pl-2.5 pr-1 text-[11px] font-bold text-fg-muted">
          {category}
          <button type="button" aria-label={`Remove ${category} from this article`} title={`Remove ${category} from this article`} onClick={() => { setError(null); setConfirming(category); }}
            className="flex size-4 items-center justify-center rounded-full hover:bg-rust-soft hover:text-rust">
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" className="size-2.5" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9" /></svg>
          </button>
        </span>
      ))}
      {confirming && (
        <ConfirmDialog
          title="Take this category off the article?"
          message={`“${title}” will no longer be in the category “${confirming}” in your articles library (articles.astrojason.com). The article and the category both stay.`}
          confirmLabel="Remove category"
          busy={busy}
          busyLabel="Removing…"
          error={error}
          onConfirm={() => void remove(confirming)}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  );
}
