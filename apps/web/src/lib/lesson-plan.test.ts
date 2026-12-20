import { describe, expect, it } from "vitest";
import { baseDate, keepReady, lessonsNeeded, MAX_PLAN_LESSONS, planItem, planRowStatus, slotKey, slotOf, updatedHistory, withSlots, type PlanItem } from "@random-knowledge/shared/lesson-plan";
import { formatDateLabel } from "./date";
import { newReviewCards } from "./srs";
import type { Lesson } from "./types";

describe("daily plan lessons", () => {
  it("keys the first lesson by its date (unchanged) and extras with a slot suffix", () => {
    expect(slotKey("2026-11-22", 1)).toBe("2026-11-22");
    expect(slotKey("2026-11-22", 3)).toBe("2026-11-22~3");
  });
  it("reads the date and slot back out of a key", () => {
    expect(baseDate("2026-11-22~3")).toBe("2026-11-22");
    expect(baseDate("2026-11-22")).toBe("2026-11-22");
    expect(slotOf("2026-11-22~3")).toBe(3);
    expect(slotOf("2026-11-22")).toBe(1);
  });
  it("prepares enough lessons to cover the goal, at least 1 and at most the cap", () => {
    expect(lessonsNeeded(15, 4)).toBe(4);
    expect(lessonsNeeded(5, 4)).toBe(2);
    expect(lessonsNeeded(5, 10)).toBe(1);
    expect(lessonsNeeded(20, 1)).toBe(MAX_PLAN_LESSONS);
    expect(lessonsNeeded(10, 0)).toBe(MAX_PLAN_LESSONS);
  });
  it("labels a plan lesson's date with its number", () => {
    expect(formatDateLabel("2026-11-22~2")).toBe(`${formatDateLabel("2026-11-22")} · Lesson 2`);
    expect(formatDateLabel("2026-11-22")).not.toContain("Lesson");
  });
  it("schedules review cards from the lesson's date, not its key suffix", () => {
    const lesson: Lesson = { category: "nature", title: "T", body: ["a", "b", "c"], wikiQuery: "w", youtubeQuery: "y", quiz: [{ question: "Q", options: ["a", "b", "c", "d"], correctIndex: 0, explanation: "e" }] };
    expect(newReviewCards(lesson, "2026-11-22~2")[0]).toMatchObject({ id: "2026-11-22~2-0", due: "2026-11-23" });
  });
});

describe("plan helpers shared by the web and mobile Today hooks", () => {
  const lesson = { title: "Tides", category: "science", body: ["one two three"], quiz: [] } as unknown as Lesson;
  const item = (slot: number, status: PlanItem["status"]): PlanItem => ({ slot, key: slotKey("2026-12-01", slot), status, done: false });

  it("keeps only the lessons already made once the goal is met", () => {
    expect(keepReady([item(1, "ready"), item(2, "queued"), item(3, "error")]).map((i) => i.slot)).toEqual([1]);
  });
  it("describes a ready lesson", () => {
    expect(planItem(2, "2026-12-01~2", lesson, true)).toMatchObject({ slot: 2, key: "2026-12-01~2", status: "ready", done: true, title: "Tides", category: "science", minutes: 1 });
  });
  it("queues the missing slots and drops waiting ones beyond the need, keeping ready ones", () => {
    const next = withSlots([item(1, "ready"), item(4, "queued"), item(5, "ready")], "2026-12-01", 3);
    expect(next.map((i) => [i.slot, i.status])).toEqual([[1, "ready"], [2, "queued"], [3, "queued"], [5, "ready"]]);
  });
  it("adds a freshly generated first lesson to the history once, capped at 60", () => {
    const entry = { date: "2026-11-30", category: "art", title: "Old" } as never;
    expect(updatedHistory([entry], lesson, null, "2026-12-01")).toHaveLength(2);
    expect(updatedHistory([entry], lesson, lesson, "2026-12-01")).toHaveLength(1);
    expect(updatedHistory(Array(60).fill(entry), lesson, null, "2026-12-01")).toHaveLength(60);
  });
});

describe("planRowStatus", () => {
  const base = { slot: 1, key: "k", done: false } as const;
  it("names each state of a plan lesson", () => {
    expect(planRowStatus({ ...base, status: "ready", minutes: 4 })).toBe("4 min");
    expect(planRowStatus({ ...base, status: "ready", done: true })).toBe("Done");
    expect(planRowStatus({ ...base, status: "error" })).toBe("Failed");
    expect(planRowStatus({ ...base, status: "generating" })).toBe("Preparing…");
    expect(planRowStatus({ ...base, status: "queued" })).toBe("Queued");
  });
});
