// @vitest-environment happy-dom

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ReviewColumns } from "./ReviewColumns";

vi.mock("@/components/share/PageFrame", () => ({ PANEL: "panel" }));
vi.mock("@/components/review/DueNotes", () => ({ DueNotes: ({ error }: { error: string | null }) => createElement("p", null, `due notes: ${error}`) }));
vi.mock("@/components/review/PastLessons", () => ({ PastLessons: () => createElement("p", null, "past lessons") }));
vi.mock("@/components/review/ReviewSession", () => ({ ReviewSession: () => createElement("p", null, "session") }));

const html = (notesError: string | null) => renderToStaticMarkup(createElement(ReviewColumns, { uid: "u1", cards: [], notes: [], notesError }));

it("says why there is nothing to review, above the past lessons", () => {
  const out = html(null);
  expect(out).not.toContain("session");
  expect(out).not.toContain("due notes");
  expect(out).toContain("past lessons");
  expect(out).toMatch(/<p class="py-6[^"]*">[^<]+<\/p>/);
});

it("keeps the notes column to show why the notes failed", () => {
  expect(html("notes are down")).toContain("due notes: notes are down");
});
