import { useState } from "react";
import type { Note, NoteMessage, NoteSession } from "../notes";
import { parseSessionReply } from "../session-protocol";
import { errorText, type QuizPlatform, type StudyClock } from "./types";

export interface TurnInput {
  current: NoteSession;
  /** The conversation so far. */
  previous: NoteMessage[];
  /** The answer being sent; none for the opener. */
  userText?: string;
  /** After the assessment: answered and saved, and never ends or re-rates the session. */
  followUp?: boolean;
}

interface CoachTurnOptions {
  platform: QuizPlatform;
  uid: string;
  note: Note;
  getToken: () => Promise<string>;
  timer: StudyClock["timer"];
  onComplete: (rating: number | undefined) => void;
}

const completion = (parsed: ReturnType<typeof parseSessionReply>) =>
  parsed.complete ? { completed_at: new Date(), ...(parsed.rating !== undefined ? { suggested_rating: parsed.rating } : {}) } : {};

/** The conversation with the coach, one streamed turn at a time. */
export function useCoachTurn({ platform, uid, note, getToken, timer, onComplete }: CoachTurnOptions) {
  const [messages, setMessages] = useState<NoteMessage[]>([]);
  const [streamText, setStreamText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<{ text?: string; followUp?: boolean } | null>(null);

  async function requestReply(outgoing: NoteMessage[], followUp: boolean) {
    return platform.streamChat({
      token: await getToken(),
      noteContext: { what_it_said: note.what_it_said, why_it_matters: note.why_it_matters, application: note.application },
      messages: outgoing,
      onText: setStreamText,
      ...(followUp && { followUp: true }),
    });
  }

  function endStream() {
    setStreamText("");
    setStreaming(false);
  }

  async function saveReply(sessionId: string, final: NoteMessage[], parsed: ReturnType<typeof parseSessionReply>) {
    try {
      await platform.notes.updateSession(uid, sessionId, { messages: final, ...completion(parsed) });
    } catch (err) {
      console.error("Failed to save the conversation", err);
      setError(`The conversation could not be saved: ${errorText(err)}`);
    }
  }

  /** Resolves whether the reply arrived. */
  async function takeTurn({ current, previous, userText, followUp = false }: TurnInput): Promise<boolean> {
    timer.pause(); // the coach is working now: waiting for it is not study time
    const outgoing: NoteMessage[] = userText === undefined ? previous : [...previous, { role: "user", content: userText }];
    setMessages(outgoing);
    setStreaming(true);
    setStreamText("");
    setError(null);
    setRetry(null);

    let reply: string;
    try {
      reply = await requestReply(outgoing, followUp);
    } catch (err) {
      console.error("Quiz turn failed", err);
      setMessages(previous);
      endStream();
      setError(errorText(err));
      setRetry({ text: userText, followUp });
      return false;
    }

    const parsed = followUp ? { ...parseSessionReply(reply), complete: false } : parseSessionReply(reply);
    const final: NoteMessage[] = [...outgoing, { role: "assistant", content: parsed.display }];
    setMessages(final);
    endStream();
    timer.start(); // the reply is on screen: reading it and answering count
    await saveReply(current.id, final, parsed);
    if (parsed.complete) onComplete(parsed.rating);
    return true;
  }

  return { messages, setMessages, streamText, streaming, error, setError, retry, takeTurn };
}
