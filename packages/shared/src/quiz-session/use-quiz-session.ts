import { useEffect, useRef, useState } from "react";
import type { Note, NoteSession } from "../notes";
import { openSession } from "./open-session";
import { errorText, type QuizPhase, type QuizPlatform, type StudyClock } from "./types";
import { useCoachTurn } from "./use-coach-turn";
import { useFollowUpAvailability } from "./use-follow-ups";
import { useRating } from "./use-rating";

export type { FollowUpState, QuizPlatform } from "./types";
export { useFollowUpDraft } from "./use-follow-ups";

/** Time spent on one turn (reading the coach, thinking, answering) counts at most this long. */
export const MAX_TURN_SECONDS = 3 * 60;

interface QuizSessionOptions {
  uid: string;
  note: Note;
  getToken: () => Promise<string>;
  study: StudyClock;
  /** Called once the rating is saved, with what to tell the person. */
  onRated: (notice: string) => void;
}

/** Time on the quiz counts toward the learning goal; what is left when an abandoned quiz is closed is saved then. */
function useFlushOnLeave({ timer, flush }: StudyClock) {
  useEffect(() => {
    return () => {
      timer.pause();
      void flush();
    };
  }, [timer, flush]);
}

/**
 * A recall-coach quiz about one note: resumes an unfinished session, streams the coach's questions, and ends
 * with a closing assessment whose suggested rating the user confirms. The rating feeds SM-2. After the assessment,
 * follow-up questions can still be asked while enough of today's tokens remain.
 * `platform` must be a stable object: define it outside the component.
 */
export function useQuizSession(platform: QuizPlatform, { uid, note, getToken, study, onRated }: QuizSessionOptions) {
  const [phase, setPhase] = useState<QuizPhase>("loading");
  const [session, setSession] = useState<NoteSession | null>(null);
  const [input, setInput] = useState("");
  const started = useRef(false);
  const { timer } = study;
  useFlushOnLeave(study);

  const coach = useCoachTurn({
    platform, uid, note, getToken, timer,
    onComplete: (suggested) => {
      rating.setSuggested(suggested);
      setPhase("rating");
    },
  });
  const rating = useRating({ platform, uid, note, session, timer, setError: coach.setError, onRated });
  const followUps = useFollowUpAvailability(platform, phase === "rating", getToken);

  async function start() {
    const opened = await openSession(platform.notes, uid, note.id);
    setSession(opened.session);
    coach.setMessages(opened.session.messages);
    if (opened.unrated) {
      rating.setSuggested(opened.suggested);
      setPhase("rating");
      return;
    }
    setPhase("chat");
    if (opened.session.messages.length === 0) await coach.takeTurn({ current: opened.session, previous: [] });
    else timer.start();
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start().catch((err) => {
      console.error("Failed to open the quiz session", err);
      coach.setError(errorText(err));
    });
    // Runs once per mount; the ref above keeps a development double-invoke from opening two sessions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(text: string, followUp = false): Promise<boolean> {
    const trimmed = text.trim();
    if (!trimmed || !session || coach.streaming) return false;
    const blocked = platform.blockedReason?.();
    if (blocked) {
      coach.setError(blocked);
      return false;
    }
    if (!followUp) setInput("");
    return coach.takeTurn({ current: session, previous: coach.messages, userText: trimmed, followUp });
  }

  /** Asks again for the turn that failed; offered only when there is one. */
  function retryTurn() {
    const { retry } = coach;
    if (!session || !retry) return;
    if (retry.text === undefined) void coach.takeTurn({ current: session, previous: [] });
    else void send(retry.text, retry.followUp);
  }

  return {
    phase,
    input,
    setInput,
    messages: coach.messages,
    streamText: coach.streamText,
    streaming: coach.streaming,
    error: coach.error,
    retry: coach.retry ? retryTurn : null,
    send,
    followUps,
    rating: rating.rating,
    saving: rating.saving,
    setChosen: rating.setChosen,
    saveRating: rating.saveRating,
  };
}
