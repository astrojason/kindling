import { describe, expect, it } from "vitest";
import type { PlanItem } from "./lesson-plan";
import { lessonRoute } from "./lesson-route";

const plan = [
  { slot: 1, key: "2026-11-28", status: "ready", done: true, title: "First" },
  { slot: 2, key: "2026-11-28~2", status: "ready", done: false, title: "Second" },
  { slot: 3, key: "2026-11-28~3", status: "generating", done: false },
  { slot: 4, key: "2026-11-28~4", status: "error", done: false, error: "Token limit reached" },
] as PlanItem[];
const at = (param: string | null, over: Partial<Parameters<typeof lessonRoute>[1]> = {}) =>
  lessonRoute(param, { phase: "lesson", date: "2026-11-28", plan, currentKey: "2026-11-28", ...over });

describe("lessonRoute", () => {
  it("is the Today home without a lesson in the URL", () => {
    expect(at(null)).toEqual({ kind: "home" });
  });

  it("shows the lesson already open, and opens another of today's ready lessons", () => {
    expect(at("2026-11-28")).toEqual({ kind: "show" });
    expect(at("2026-11-28~2")).toEqual({ kind: "open", key: "2026-11-28~2" });
  });

  it("sends a lesson from another day to its saved page", () => {
    expect(at("2026-11-20")).toEqual({ kind: "past", key: "2026-11-20" });
    expect(at("2026-11-20~2")).toEqual({ kind: "past", key: "2026-11-20~2" });
  });

  it("waits while today is still loading, and says when a lesson is still being prepared or failed", () => {
    expect(at("2026-11-28~2", { phase: "loading" })).toEqual({ kind: "wait" });
    expect(at("2026-11-28~3")).toEqual({ kind: "preparing" });
    expect(at("2026-11-28~4")).toEqual({ kind: "failed", error: "Token limit reached" });
  });

  it("waits for the plan while it is still growing, then says the lesson is not in it", () => {
    expect(at("2026-11-28~5")).toEqual({ kind: "preparing" });
    expect(at("2026-11-28~5", { plan: plan.slice(0, 2) })).toEqual({ kind: "missing" });
    expect(at("nonsense")).toEqual({ kind: "missing" });
  });
});
