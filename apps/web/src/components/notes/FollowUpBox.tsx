"use client";

import type { KeyboardEvent } from "react";
import { useFollowUpDraft, type FollowUpState } from "@random-knowledge/shared/use-quiz-session";
import { fieldClass } from "@/components/form/field";

/** After the closing assessment: ask the coach about the note, while enough of today's tokens remain. */
export function FollowUpBox({ state, busy, onAsk }: { state: FollowUpState; busy: boolean; onAsk: (question: string) => Promise<boolean> }) {
  const { text, setText, ask } = useFollowUpDraft(busy, onAsk);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void ask();
    }
  }

  if (state.kind === "checking") return <p role="status" className="mt-4 text-xs text-fg-muted">Checking whether follow-up questions are available…</p>;
  if (state.kind === "error") return <pre role="alert" className="mt-4 whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">Could not check whether follow-up questions are available: {state.message}</pre>;
  if (state.kind === "off") return <p className="mt-4 text-xs text-fg-muted">Follow-up questions are paused for today: the token budget is nearly used up, and the rest is kept for lessons.</p>;
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-bold text-fg-strong">Still curious? Ask a follow-up</p>
      <textarea aria-label="Follow-up question" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} disabled={busy} rows={2} placeholder="Ask about anything in the assessment…" className={fieldClass} />
      <button type="button" disabled={busy || !text.trim()} onClick={() => void ask()} className="rounded-button border-2 border-accent px-4 py-1.5 text-sm font-extrabold text-accent hover:bg-accent-soft disabled:opacity-50">
        {busy ? "Thinking…" : "Ask"}
      </button>
    </div>
  );
}
