import { parseSessionReply } from "@random-knowledge/shared/session-protocol";
import type { NoteMessage } from "@random-knowledge/shared/notes";
import { MarkdownBody } from "./MarkdownBody";

/** The conversation so far, plus the coach's reply while it streams in. */
export function QuizTranscript({ messages, streaming, streamText }: { messages: NoteMessage[]; streaming: boolean; streamText: string }) {
  if (messages.length === 0 && !streaming) return null;
  return (
    <div className="mt-4 space-y-3">
          {messages.map((m, i) =>
            m.role === "assistant" ? (
              <div key={i} className="rounded-sm bg-accent-soft px-3.5 py-3"><MarkdownBody>{m.content}</MarkdownBody></div>
            ) : (
              <p key={i} className="ml-8 whitespace-pre-wrap rounded-sm border border-border px-3.5 py-3 text-sm text-fg">{m.content}</p>
            ),
          )}
          {streaming && (
            <div className="rounded-sm bg-accent-soft px-3.5 py-3">
              {streamText ? <MarkdownBody>{parseSessionReply(streamText).display}</MarkdownBody> : <p className="text-sm text-fg-muted">Thinking…</p>}
            </div>
          )}
        </div>
  );
}
