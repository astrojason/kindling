import { useEffect, useState } from "react";
import type { Note } from "../notes";
import type { createNotesApi } from "../notes-firestore";

/** The user's live notes: `notes` is null until the first snapshot, and a failure is logged and returned in full. */
export function useNotes(subscribe: ReturnType<typeof createNotesApi>["subscribeToNotes"], uid: string): { notes: Note[] | null; error: string | null } {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      subscribe(uid, setNotes, (err) => {
        console.error("Failed to load notes", err);
        setError(err.message);
      }),
    [subscribe, uid],
  );

  return { notes, error };
}
