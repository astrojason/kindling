import type { User } from "firebase/auth";
import { pickCategory, type CategoryKey, type Weights } from "../categories";
import { slotOf } from "../lesson-plan";
import type { GeneratedLesson, HistoryEntry, Lesson } from "../types";
import type { LessonPlatform } from "./types";

async function requestLesson(platform: LessonPlatform, user: User, payload: object): Promise<GeneratedLesson & { category: CategoryKey }> {
  const idToken = await user.getIdToken();
  const res = await platform.postGenerate({
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify(payload),
  });
  if (res.ok) return res.json();
  // A body that is not JSON (e.g. a gateway's HTML page) leaves the status as the message.
  const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  throw new Error(body.error || `HTTP ${res.status}`);
}

/** Generates the lesson for one slot of a day, saves it, and records it in history. */
export async function createDailyLesson(
  platform: LessonPlatform,
  user: User,
  date: string,
  { weights, history, categories }: { weights: Weights; history: HistoryEntry[]; categories: CategoryKey[] }
): Promise<{ lesson: Lesson; history: HistoryEntry[] }> {
  const recentCats = history.slice(-2).map((entry) => entry.category);
  const category = pickCategory(weights, recentCats, categories);
  const recentTitles = history.slice(-12).map((entry) => entry.title);
  const lesson = await requestLesson(platform, user, { category, recentTitles, ...(slotOf(date) > 1 && { slot: slotOf(date) }) });
  await platform.store.setLesson(user.uid, date, lesson);
  const nextHistory = await platform.store.appendHistory(user.uid, { date, category, title: lesson.title }, history);
  return { lesson, history: nextHistory };
}
