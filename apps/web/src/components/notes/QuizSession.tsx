"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Note } from "@random-knowledge/shared/notes";
import { MAX_TURN_SECONDS, useQuizSession } from "@random-knowledge/shared/use-quiz-session";
import { useToast } from "@/components/Toast";
import { followUpsAvailable, streamChat } from "@/lib/chat-stream";
import { addStats } from "@/lib/firestore";
import { useStudyTimer } from "@/lib/useStudyTimer";
import * as notes from "@/lib/notes-firestore";
import { LoadingView } from "@/components/lesson/LoadingView";
import { FollowUpBox } from "./FollowUpBox";
import { QuizTranscript } from "./QuizTranscript";
import { RatingPanel } from "./RatingPanel";
import { fieldClass } from "@/components/form/field";

const platform = {
  notes,
  addStats: (...args: Parameters<typeof addStats>) => addStats(...args),
  streamChat,
  followUpsAvailable: (token: string) => followUpsAvailable(token),
  blockedReason: () => (navigator.onLine ? null : "No internet connection — quiz sessions need a live connection."),
};
const errorClass = "whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all";

/** The recall-coach quiz about one note (see useQuizSession). */
export function QuizSession({ uid, note, getToken }: { uid: string; note: Note; getToken: () => Promise<string> }) {
  const router = useRouter();
  const toast = useToast();
  const study = useStudyTimer(uid, MAX_TURN_SECONDS);
  const { phase, input, setInput, messages, streamText, streaming, error, retry, send, followUps, rating, saving, setChosen, saveRating } = useQuizSession(platform, {
    uid, note, getToken, study,
    onRated: (notice) => {
      toast(notice);
      router.push(`/notes/${note.id}`);
    },
  });
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, streamText]);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  }

  return (
    <div>
      <Link href={`/notes/${note.id}`} className="text-xs font-bold text-fg-muted hover:text-fg">← {note.title}</Link>
      <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wide text-accent">Quiz · {note.tag}</p>

      {phase === "loading" && !error && <LoadingView text="Opening your session" />}

      <QuizTranscript messages={messages} streaming={streaming} streamText={streamText} />
      <div ref={bottom} />

      {error && (
        <div className="mt-4 space-y-2">
          <pre role="alert" className={errorClass}>{error}</pre>
          {retry && (
            <button type="button" onClick={retry} className="rounded-button border-2 border-border px-3 py-1.5 text-sm font-extrabold text-fg-muted hover:border-accent">
              Retry
            </button>
          )}
        </div>
      )}

      {phase === "chat" && (
        <div className="mt-4 space-y-2">
          <textarea
            aria-label="Your answer"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={streaming}
            rows={3}
            placeholder="Answer in your own words…"
            className={fieldClass}
          />
          <button type="button" disabled={streaming || !input.trim()} onClick={() => void send(input)} className="rounded-button bg-accent px-4 py-1.5 text-sm font-extrabold text-accent-fg hover:opacity-85 disabled:opacity-50">
            {streaming ? "Thinking…" : "Send"}
          </button>
        </div>
      )}

      {phase === "rating" && <RatingPanel rating={rating} saving={saving} onChoose={setChosen} onSave={(value) => void saveRating(value)} />}

      {phase === "rating" && <FollowUpBox state={followUps} busy={streaming} onAsk={(question) => send(question, true)} />}
    </div>
  );
}
