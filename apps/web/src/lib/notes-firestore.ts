import { createNotesApi } from "@random-knowledge/shared/notes-firestore";
import { db } from "@/lib/firebase";

export const {
  createNote,
  updateNote,
  softDeleteNote,
  getNote,
  updateNoteAfterRating,
  subscribeToNotes,
  createSession,
  updateSession,
  getIncompleteSession,
  getCompletedSessions,
  incrementNotesStats,
  decrementNoteCount,
  getNoteSettings,
  updateNoteSettings,
} = createNotesApi(db);
