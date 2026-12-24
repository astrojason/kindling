// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ShareInvite } from "./ShareInvite";

const signIn = vi.fn();
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ signIn, error: null }) }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: unknown }) => createElement("a", { href }, children as never) }));

let container: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const render = async (response: Response) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  await act(async () => root.render(createElement(ShareInvite, { id: "abc" })));
};

it("shows who shared what, and signs in", async () => {
  await render(Response.json({ ownerName: "Sam", title: "Tides", category: "nature" }));
  expect(container.textContent).toContain("Sam shared a lesson with you");
  expect(container.textContent).toContain("Tides");
  await act(async () => container.querySelector("button")!.click());
  expect(signIn).toHaveBeenCalled();
});

it("still invites when the share is gone", async () => {
  await render(new Response(null, { status: 404 }));
  expect(container.textContent).toContain("You've been sent a lesson");
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it("shows why the preview failed", async () => {
  await render(Response.json({ error: "share store is down" }, { status: 500 }));
  expect(container.querySelector('[role="alert"]')!.textContent).toBe("share store is down");
});
