// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlanItem } from "@/lib/lesson-plan";
import type { Lesson } from "@/lib/types";
import { useDailyLesson } from "@/lib/useDailyLesson";
import { goTo, routerCalls } from "@/test/navigation";
import { DailyLesson } from "./DailyLesson";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/useDailyLesson", () => ({ useDailyLesson: vi.fn() }));
vi.mock("@/lib/firestore", () => ({ createShare: vi.fn() }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null, claims: null, signOut: vi.fn() }) }));
vi.mock("@/lib/useNotes", () => ({ useNotes: () => ({ notes: [], error: null }) }));
vi.mock("@/lib/usePendingRequests", () => ({ usePendingRequests: () => ({ count: null, error: null }) }));
vi.mock("@/components/Toast", () => ({ useToast: () => vi.fn() }));

const lesson = { category: "nature", title: "Leaves", body: ["Para"], quiz: [] } as unknown as Lesson;
const plan = [
  { slot: 1, key: "2026-11-28", status: "ready", done: false, title: "Leaves" },
  { slot: 2, key: "2026-11-28~2", status: "ready", done: false, title: "Tides" },
] as PlanItem[];
const openLesson = vi.fn(async () => {});
type State = ReturnType<typeof useDailyLesson>;
const state = (): State => ({
  phase: "lesson", date: "2026-11-28", lesson, streak: { streak: 0, longest: 0, lastDate: null }, weights: {} as State["weights"], selectedCategories: ["nature"],
  progress: null, quiz: { qIndex: 0, correct: 0, selected: null, answers: [] }, preReview: { qIndex: 0 }, errorMessage: null, rewardError: null, earnedXp: null,
  lessonKey: "2026-11-28", plan, categoryKeys: ["nature"],
  actions: { retry: vi.fn(), startQuiz: vi.fn(), answerPreReview: vi.fn(), skipPreReview: vi.fn(), selectOption: vi.fn(), nextQuestion: vi.fn(), adjustWeight: vi.fn(), saveCategories: vi.fn(), openLesson, retryPlan: vi.fn() },
} as State);

let container: HTMLElement;
let root: Root;
const desktop = (matches: boolean) => vi.stubGlobal("matchMedia", () => ({ matches, addEventListener: () => {}, removeEventListener: () => {} }));
const render = () => act(async () => root.render(createElement(DailyLesson)));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.mocked(useDailyLesson).mockReturnValue(state());
  openLesson.mockClear();
  desktop(false);
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("linking to one of today's lessons", () => {
  it("opens the lesson the URL names", async () => {
    goTo("/?lesson=2026-11-28~2");
    await render();
    expect(openLesson).toHaveBeenCalledWith("2026-11-28~2");
    expect(container.textContent).toContain("Opening the lesson");
  });

  it("shows the lesson already open without reopening it", async () => {
    goTo("/?lesson=2026-11-28");
    await render();
    expect(openLesson).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Leaves");
  });

  it("sends a lesson from another day to its saved page", async () => {
    goTo("/?lesson=2026-11-20");
    await render();
    expect(routerCalls.replace).toEqual(["/lesson/2026-11-20"]);
  });

  it("goes back to Today through the URL", async () => {
    goTo("/?lesson=2026-11-28");
    await render();
    await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Today"))!.click());
    expect(routerCalls.push).toEqual(["/"]);
  });

  it("uses the desktop layout on a wide window", async () => {
    desktop(true);
    goTo("/?lesson=2026-11-28");
    await render();
    expect(container.querySelector("aside[aria-label='Beside the lesson']")).not.toBeNull();
    expect(container.querySelector("a[href='/']")?.textContent).toContain("Today");
  });
});
