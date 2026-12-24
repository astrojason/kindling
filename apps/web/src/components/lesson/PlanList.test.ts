import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { PlanItem } from "@/lib/lesson-plan";
import { PlanList } from "./PlanList";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: unknown }) => createElement("a", { href }, children as never) }));

const plan = [
  { slot: 1, key: "2026-12-01", status: "ready", done: true, title: "Tides" },
  { slot: 2, key: "2026-12-01~2", status: "ready", done: false, category: "nature", minutes: 5 },
  { slot: 3, key: "2026-12-01~3", status: "error", done: false },
  { slot: 4, key: "2026-12-01~4", status: "queued", done: false },
] as PlanItem[];
const html = (items: PlanItem[]) => renderToStaticMarkup(createElement(PlanList, { plan: items, currentKey: "2026-12-01" }));

it("links the other ready lessons and says how far along the rest are", () => {
  const out = html(plan);
  expect(out).toContain('aria-current="page"');
  expect(out).toContain('href="/?lesson=2026-12-01~2"');
  expect(out).toContain("Nature &amp; Animal Behavior");
  expect(out).toContain("5 min");
  expect(out).toContain("Failed");
  expect(out).toContain("Lesson 4");
  expect(out).toContain("Queued");
});

it("is left out when there is only one lesson", () => {
  expect(html(plan.slice(0, 1))).toBe("");
});
