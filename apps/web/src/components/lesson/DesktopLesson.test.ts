import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PlanItem } from "@/lib/lesson-plan";
import type { Lesson } from "@/lib/types";
import type { useDailyLesson } from "@/lib/useDailyLesson";
import { DesktopLesson } from "./DesktopLesson";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/firestore", () => ({ createShare: vi.fn() }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null, claims: null, signOut: vi.fn() }) }));
vi.mock("@/components/Toast", () => ({ useToast: () => vi.fn() }));

const lesson = {
  category: "nature", title: "Why leaves turn red", body: ["First paragraph", "Second", "Third"],
  wikiQuery: "leaf color", youtubeQuery: "leaf color video",
  sources: [{ url: "https://a.example/x", title: "Arboretum" }], paragraphSources: [[1], [1], [1]],
  diagram: { title: "Pigments", subtitle: "Three of them", labels: [{ term: "Chlorophyll", note: "Green." }], principles: ["Light matters"] },
  quiz: [{ question: "Which pigment is green?", options: ["Chlorophyll", "Anthocyanin"], correctIndex: 0, explanation: "Chlorophyll." }],
} as unknown as Lesson;
const plan = [
  { slot: 1, key: "2026-11-28", status: "ready", done: true, title: "Why leaves turn red", category: "nature", minutes: 4 },
  { slot: 2, key: "2026-11-28~2", status: "ready", done: false, title: "Tides", minutes: 5 },
  { slot: 3, key: "2026-11-28~3", status: "generating", done: false },
] as PlanItem[];

type State = ReturnType<typeof useDailyLesson>;
const state = (phase: State["phase"]): State => ({
  phase, date: "2026-11-28", lesson, streak: { streak: 3, longest: 3, lastDate: "2026-11-27" }, weights: {} as State["weights"], selectedCategories: ["nature"],
  progress: { done: true, correct: 1, total: 1, answers: [0] }, quiz: { qIndex: 0, correct: 0, selected: null, answers: [] }, preReview: { qIndex: 0 },
  errorMessage: null, rewardError: null, earnedXp: 20, lessonKey: "2026-11-28", plan, categoryKeys: ["nature"],
  actions: { retry: vi.fn(), startQuiz: vi.fn(), answerPreReview: vi.fn(), skipPreReview: vi.fn(), selectOption: vi.fn(), nextQuestion: vi.fn(), adjustWeight: vi.fn(), saveCategories: vi.fn(), openLesson: vi.fn(), retryPlan: vi.fn() },
} as State);
const html = (phase: State["phase"], over: Partial<Parameters<typeof DesktopLesson>[0]> = {}) => renderToStaticMarkup(createElement(DesktopLesson, {
  state: state(phase), uid: "u1", streakCount: 3, content: null, showBack: true, menu: { show: true, categoryCount: 1, onEdit: vi.fn() }, ...over,
}));

describe("DesktopLesson", () => {
  it("puts the title, where the lesson sits in today's plan and the reading step in the banner", () => {
    const out = html("lesson");
    expect(out).toContain("Lesson 1 of 3 · Nature &amp; Animal Behavior · 4 min");
    expect(out).toMatch(/<h1[^>]*>Why leaves turn red<\/h1>/);
    expect(out).toMatch(/aria-current="step"[^>]*>.*?Read<\/li>/);
    expect(out).toContain('href="/"');
    expect(out).toContain("3 day streak");
  });

  it("reads in a wide column, with the diagram, sources and the rest of today's plan beside it", () => {
    const out = html("lesson");
    const [main, aside] = out.split('aria-label="Beside the lesson"');
    expect(main).toContain("First paragraph");
    expect(main).toContain("Take the quiz");
    expect(aside).toContain("Pigments");
    expect(aside).toContain("Arboretum");
    expect(aside).toContain('href="/?lesson=2026-11-28~2"');
    expect(aside).toContain("Preparing…");
  });

  it("keeps the lesson text and sources out of the way during the quiz", () => {
    const out = html("quiz");
    expect(out).toContain("Which pigment is green?");
    expect(out).not.toContain("First paragraph");
    expect(out).not.toContain("Arboretum");
  });

  it("shows the score, the next lesson and the more/less choice once the lesson is done", () => {
    const out = html("done");
    expect(out).toContain("1 of 1 today");
    expect(out).toContain("+20 points");
    expect(out).toContain('href="/?lesson=2026-11-28~2"');
    expect(out).toContain("Show more of this");
    expect(out).toContain("Read the lesson again");
  });

  it("shows what stands in for the lesson (loading, an error, the category picker) in its place", () => {
    const out = html("loading", { content: "Setting things up", title: undefined });
    expect(out).toContain("Setting things up");
    expect(out).toContain("Today’s lesson");
    expect(out).not.toContain("Take the quiz");
  });

  it("has no way back to Today mid-quiz", () => {
    expect(html("quiz", { showBack: false })).not.toContain("‹ Today");
  });
});
