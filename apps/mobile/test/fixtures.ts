import { todayStr } from "@random-knowledge/shared/date";
import type { PlanItem } from "@random-knowledge/shared/lesson-plan";
import type { Note } from "@random-knowledge/shared/notes";
import type { Lesson, ReviewCard, StatsData, StreakData } from "@random-knowledge/shared/types";
import { vi } from "vitest";

export const today = todayStr();

const stamp = (daysFromNow: number) => {
  const date = new Date(Date.now() + daysFromNow * 86_400_000);
  return { toDate: () => date, toMillis: () => date.getTime(), seconds: Math.floor(date.getTime() / 1000) };
};

export const user = {
  uid: "u1",
  email: "a@example.com",
  displayName: "Ada",
  providerData: [{ providerId: "google.com" }],
  getIdToken: vi.fn(async () => "token"),
};

const question = { question: "Why?", options: ["Because", "No"], correctIndex: 0, explanation: "It is so." };

export const lesson: Lesson = {
  title: "Tides",
  category: "psychology",
  body: ["The moon pulls."],
  wikiQuery: "Tide",
  youtubeQuery: "tides explained",
  quiz: [question],
} as Lesson;

export const card: ReviewCard = { id: "c1", lessonDate: today, lessonTitle: "Tides", category: "psychology", ...question, box: 1, due: today };

export const stats: StatsData = { xp: 120, goalMinutes: 10, seconds: { [today]: 240 } };

export const streak: StreakData = { streak: 3, longest: 9, lastDate: today };

export const note = (over: Partial<Note> = {}): Note =>
  ({
    id: "n1",
    title: "Spacing effect",
    tag: "memory",
    source_url: "https://example.com/a",
    what_it_said: "Space your reviews.",
    why_it_matters: "You keep more.",
    application: "Review tomorrow.",
    created_at: stamp(-3),
    next_review_at: stamp(-1),
    last_reviewed_at: null,
    interval_days: 1,
    easiness_factor: 2.5,
    session_count: 0,
    last_rating: 3,
    deleted_at: null,
    ...over,
  }) as unknown as Note;

export const planItem = (over: Partial<PlanItem> = {}): PlanItem => ({ slot: 1, key: today, status: "ready", done: false, title: "Tides", category: "psychology", minutes: 4, ...over });

export const plan: PlanItem[] = [
  planItem({ done: true }),
  planItem({ slot: 2, key: `${today}~2`, title: "Volcanoes" }),
  planItem({ slot: 3, key: `${today}~3`, status: "generating", title: undefined, category: undefined }),
  planItem({ slot: 4, key: `${today}~4`, status: "error", title: undefined, error: "Model was busy" }),
];
