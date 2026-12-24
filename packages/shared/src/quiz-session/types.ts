import type { createNotesApi } from "../notes-firestore";
import type { NoteMessage } from "../notes";

export type NotesStore = Pick<
  ReturnType<typeof createNotesApi>,
  "createSession" | "getCompletedSessions" | "getIncompleteSession" | "updateSession" | "updateNoteAfterRating" | "incrementNotesStats"
>;

/** What differs between web and mobile. */
export interface QuizPlatform {
  notes: NotesStore;
  addStats: (uid: string, date: string, stats: { seconds: number }) => Promise<unknown>;
  streamChat: (args: {
    token: string;
    noteContext: { what_it_said: string; why_it_matters: string; application: string };
    messages: NoteMessage[];
    onText: (textSoFar: string) => void;
    followUp?: boolean;
  }) => Promise<string>;
  followUpsAvailable: (token: string) => Promise<boolean>;
  /** Why an answer cannot be sent right now (e.g. offline), or null. */
  blockedReason?: () => string | null;
}

/** The study clock of useStudyTimer, which each platform provides. */
export interface StudyClock {
  timer: { start: () => void; pause: () => void; take: () => number };
  flush: () => unknown;
}

export type QuizPhase = "loading" | "chat" | "rating";

export type FollowUpState = { kind: "checking" } | { kind: "on" } | { kind: "off" } | { kind: "error"; message: string };

export const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));
