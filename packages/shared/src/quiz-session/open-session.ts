import type { NoteSession } from "../notes";
import { ratingFromStoredReplies } from "../session-protocol";
import type { NotesStore } from "./types";

/** The session to show: an unrated finished one goes back to its rating, otherwise the unfinished one or a new one. */
export async function openSession(notes: NotesStore, uid: string, noteId: string): Promise<{ session: NoteSession; unrated: boolean; suggested?: number }> {
  const [open, completed] = await Promise.all([notes.getIncompleteSession(uid, noteId), notes.getCompletedSessions(uid, noteId)]);
  const unrated = completed.find((s) => s.self_rating === null);
  if (unrated) return { session: unrated, unrated: true, suggested: unrated.suggested_rating ?? ratingFromStoredReplies(unrated.messages) };
  const session: NoteSession = open ?? {
    id: await notes.createSession(uid, noteId), note_id: noteId, messages: [], completed_at: null, self_rating: null, suggested_rating: null,
  };
  return { session, unrated: false };
}
