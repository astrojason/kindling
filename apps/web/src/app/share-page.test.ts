// @vitest-environment happy-dom

import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addToStash, getShare, getStashEntry } from "@/lib/firestore";
import SharePage from "./share/[id]/page";

vi.mock("@/lib/firestore", () => ({ addToStash: vi.fn(), getShare: vi.fn(), getStashEntry: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "s1" }) }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: unknown }) => createElement("a", { href }, children as never) }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { uid: "me" } }) }));
vi.mock("@/components/AccessGate", () => ({ AccessGate: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/share/PageFrame", () => ({
  PAGE_BODY: "",
  PageFrame: ({ children }: { children: ReactNode }) => children,
  LoadState: ({ state, children }: { state: { data: unknown }; children: (data: unknown) => ReactNode }) => (state.data ? children(state.data) : null),
}));
vi.mock("@/components/share/SavedLesson", () => ({ SavedLesson: ({ actions }: { actions: ReactNode }) => actions }));
vi.mock("@/components/share/ShareButton", () => ({ ShareButton: () => null }));
vi.mock("@/components/share/ShareInvite", () => ({ ShareInvite: () => null }));

let container: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getShare).mockResolvedValue({ id: "s1", title: "Tides", ownerName: "Sam", lesson: {} } as never);
  vi.mocked(getStashEntry).mockResolvedValue(null);
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

const render = () => act(async () => root.render(createElement(SharePage)));
const add = () => act(async () => container.querySelector("button")!.click());

it("adds the lesson to the stash and says where it went", async () => {
  await render();
  await add();
  expect(addToStash).toHaveBeenCalled();
  expect(container.textContent).toContain("In your stash.");
});

it("shows why it could not be added", async () => {
  vi.mocked(addToStash).mockRejectedValue(new Error("stash is full"));
  await render();
  await add();
  expect(container.querySelector('[role="alert"]')!.textContent).toBe("stash is full");
});

it("shows why the stash could not be checked", async () => {
  vi.mocked(getStashEntry).mockRejectedValue(new Error("no stash"));
  await render();
  expect(container.querySelector('[role="alert"]')!.textContent).toBe("no stash");
});
