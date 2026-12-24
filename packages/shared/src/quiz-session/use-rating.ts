import { useState } from "react";
import type { Note, NoteSession } from "../notes";
import { computeSM2 } from "../sm2";
import { recordFinishedSession } from "./finish-session";
import { errorText, type QuizPlatform, type StudyClock } from "./types";

interface RatingOptions {
  platform: QuizPlatform;
  uid: string;
  note: Note;
  session: NoteSession | null;
  timer: StudyClock["timer"];
  setError: (error: string | null) => void;
  onRated: (notice: string) => void;
}

/** The self-rating that feeds SM-2: the coach's suggestion until the reader chooses one. */
export function useRating({ platform, uid, note, session, timer, setError, onRated }: RatingOptions) {
  const [suggested, setSuggested] = useState<number | undefined>(undefined);
  const [chosen, setChosen] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  async function saveRating(rating: number) {
    if (!session) return;
    setSaving(true);
    setError(null);
    try {
      const sm2 = computeSM2({ rating, intervalDays: note.interval_days, easinessFactor: note.easiness_factor, sessionCount: note.session_count });
      await platform.notes.updateNoteAfterRating(uid, note.id, sm2, rating);
      await platform.notes.updateSession(uid, session.id, { self_rating: rating });
    } catch (err) {
      console.error("Failed to save the rating", err);
      setError(errorText(err));
      setSaving(false);
      return;
    }
    // The rating itself is saved; whatever else could not be, the user is told rather than left to wonder.
    timer.pause();
    const failures = await recordFinishedSession(platform, uid, rating, timer.take());
    onRated(failures.length > 0 ? `Recall saved, but ${failures.join(" and ")}` : "Recall saved.");
  }

  return { rating: chosen ?? suggested ?? null, saving, setSuggested, setChosen, saveRating };
}
