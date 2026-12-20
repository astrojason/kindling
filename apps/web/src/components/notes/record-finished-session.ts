import { addStats } from "@/lib/firestore";
import { todayStr } from "@/lib/date";
import { incrementNotesStats } from "@/lib/notes-firestore";

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Counts a rated quiz in the notes stats and its study time toward today's goal; returns what could not be saved. */
export async function recordFinishedSession(uid: string, rating: number, seconds: number): Promise<string[]> {
  const failures: string[] = [];
  try {
    await incrementNotesStats(uid, { total_sessions: 1, ...(rating >= 3 ? { passing_sessions: 1 } : {}) });
  } catch (err) {
    console.error("Failed to update the notes stats", err);
    failures.push(`its stats could not be updated: ${message(err)}`);
  }
  if (seconds > 0) {
    try {
      await addStats(uid, todayStr(), { seconds });
    } catch (err) {
      console.error("Failed to record study time", err);
      failures.push(`its study time could not be recorded: ${message(err)}`);
    }
  }
  return failures;
}
