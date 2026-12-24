"use client";

import { useArticleDraft } from "@random-knowledge/shared/hooks/use-article-draft";
import type { CreateNoteInput } from "@random-knowledge/shared/notes";
import { requestJson } from "@/lib/api-client";
import { fieldClass } from "@/components/form/field";


/** Paste an article and let the AI draft a note from it: the pasted text becomes "What did it say?" exactly, and the AI drafts the rest; the draft is handed back for the user to review and edit. */
export function DraftFromArticle({ getToken, onDraft }: { getToken: () => Promise<string>; onDraft: (draft: Partial<CreateNoteInput>) => void }) {
  const { title, setTitle, text, setText, busy, error, draft, ready } = useArticleDraft(requestJson, getToken, onDraft);

  return (
    <div className="space-y-3 rounded-sm border border-border p-3.5">
      <p className="text-sm font-bold text-fg-strong">Draft from an article</p>
      <input aria-label="Article title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Article title" className={fieldClass} />
      <textarea aria-label="Article text" value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Paste the article text…" className={fieldClass} />
      {error && <pre role="alert" className="whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">{error}</pre>}
      <button
        type="button"
        disabled={busy || !ready}
        onClick={() => void draft()}
        className="rounded-button bg-accent px-3.5 py-1.5 text-sm font-extrabold text-accent-fg hover:opacity-85 disabled:opacity-50"
      >
        {busy ? "Drafting…" : "Draft a note"}
      </button>
    </div>
  );
}
