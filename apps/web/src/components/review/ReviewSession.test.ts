// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { ReviewCard } from "@/lib/types";
import { ReviewSession } from "./ReviewSession";

vi.mock("@/lib/firestore", () => ({ addStats: vi.fn(), saveReviewCard: vi.fn() }));
vi.mock("@/components/lesson/MathText", () => ({ MathText: ({ text }: { text: string }) => text }));

const card = (id: string): ReviewCard => ({ id, lessonDate: "2026-11-01", lessonTitle: "T", category: "nature", question: id, options: ["a", "b"], correctIndex: 0, explanation: "E", box: 1, due: "2026-11-02" });

it("keeps the cards it started with when the day's picks are recalculated", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () => root.render(createElement(ReviewSession, { uid: "u", today: "2026-12-05", cards: [card("first"), card("second")] })));
  await act(async () => root.render(createElement(ReviewSession, { uid: "u", today: "2026-12-05", cards: [card("other")] })));
  expect(container.textContent).toContain("Card 1 of 2");
  expect(container.textContent).toContain("first");
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
