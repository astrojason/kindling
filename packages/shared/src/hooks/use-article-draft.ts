import { useState } from "react";
import type { CreateNoteInput } from "../notes";

type Request = (path: string, token: string, init: { method: string; body: string }) => Promise<unknown>;

/** Paste an article and let the AI draft a note from it; the draft is handed back to review and edit. */
export function useArticleDraft(requestJson: Request, getToken: () => Promise<string>, onDraft: (draft: Partial<CreateNoteInput>) => void) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function draft() {
    setError(null);
    setBusy(true);
    try {
      const body = JSON.stringify({ title: title.trim(), content: text.trim() });
      const result = (await requestJson("/api/notes/draft", await getToken(), { method: "POST", body })) as Partial<CreateNoteInput>;
      onDraft({ title: title.trim(), tag: result.tag, what_it_said: result.what_it_said, why_it_matters: result.why_it_matters, application: result.application });
    } catch (err) {
      console.error("Failed to draft a note", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return { title, setTitle, text, setText, busy, error, draft, ready: !!title.trim() && !!text.trim() };
}
