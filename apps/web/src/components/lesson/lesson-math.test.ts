// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { Lesson, ReviewCard } from "@/lib/types";

vi.mock("@/lib/firestore", () => ({ addStats: vi.fn(), saveReviewCard: vi.fn() }));

const { PreReviewView } = await import("./PreReviewView");
const { DiagramView } = await import("./DiagramView");
const { ReviewSession } = await import("@/components/review/ReviewSession");
const { TrueFalseGame } = await import("@/components/games/TrueFalseGame");

const math = String.raw`\(\Sigma\)`;

function mount(element: ReturnType<typeof createElement>) {
  const container = document.createElement("div");
  act(() => createRoot(container).render(element));
  return container;
}

function rawBackslashes(container: HTMLElement): boolean {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".katex").forEach((el) => el.remove());
  return clone.textContent?.includes("\\") ?? false;
}

describe("math outside the main quiz", () => {
  it("renders LaTeX in the warm-up question and options", () => {
    const lesson = { preQuiz: [{ question: `What is ${math}?`, options: [math, "B", "C"], correctIndex: 0, explanation: "" }] } as unknown as Lesson;
    const container = mount(createElement(PreReviewView, { lesson, preReview: { qIndex: 0 }, onAnswer: () => {}, onSkip: () => {} }));
    expect(container.querySelectorAll(".katex").length).toBe(2);
    expect(rawBackslashes(container)).toBe(false);
  });

  it("renders LaTeX on a review card, its answer and explanation", () => {
    const card = { id: "c", question: `What is ${math}?`, options: [math, "B"], correctIndex: 0, explanation: `${math} holds the values.`, category: "science" } as unknown as ReviewCard;
    const container = mount(createElement(ReviewSession, { uid: "u", today: "2026-11-28", cards: [card] }));
    act(() => (container.querySelector("button") as HTMLButtonElement).click());
    expect(container.querySelectorAll(".katex").length).toBe(3);
    expect(rawBackslashes(container)).toBe(false);
  });

  it("renders LaTeX in the diagram and the true/false game", () => {
    const diagram = mount(createElement(DiagramView, { diagram: { title: "T", subtitle: "S", labels: [{ term: math, note: "n" }], principles: [math] } }));
    expect(diagram.querySelectorAll(".katex").length).toBe(2);
    const game = mount(createElement(TrueFalseGame, { statements: [{ statement: `${math} is diagonal`, isTrue: true }], onFinish: () => {} }));
    expect(rawBackslashes(game)).toBe(false);
  });
});
