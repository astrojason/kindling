// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getPreReviewEnabled, getSelectedCategories, getStats, getSpeedReadWpm, getStreak, setPreReviewEnabled, setSpeedReadWpm } from "@/lib/firestore";
import { getNoteSettings } from "@/lib/notes-firestore";
import { ToastProvider } from "@/components/Toast";
import ProfilePage from "./page";

vi.mock("@/lib/firestore", () => ({ getPreReviewEnabled: vi.fn(), setPreReviewEnabled: vi.fn(), getSelectedCategories: vi.fn(), setSelectedCategories: vi.fn(), getStats: vi.fn(), getStreak: vi.fn(), setGoalMinutes: vi.fn(), resetAllUserData: vi.fn(), getSpeedReadWpm: vi.fn(), setSpeedReadWpm: vi.fn() }));
vi.mock("@/components/nav/TabBar", () => ({ TabBar: () => null }));
vi.mock("@/lib/notes-firestore", () => ({ getNoteSettings: vi.fn(), updateNoteSettings: vi.fn() }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { uid: "reader", displayName: "Reader" }, claims: {} }) }));
vi.mock("@/lib/usePendingRequests", () => ({ usePendingRequests: () => ({ count: null, error: null }) }));
vi.mock("@/components/AccessGate", () => ({ AccessGate: ({ children }: { children: unknown }) => children }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/profile" }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: unknown }) => createElement("a", { href }, children as never) }));

let container: HTMLElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.mocked(getPreReviewEnabled).mockResolvedValue(false);
  vi.mocked(getSpeedReadWpm).mockResolvedValue(300);
  vi.mocked(setSpeedReadWpm).mockResolvedValue(undefined);
  vi.mocked(setPreReviewEnabled).mockResolvedValue(undefined);
  vi.mocked(getSelectedCategories).mockResolvedValue(null);
  vi.mocked(getStats).mockResolvedValue({ xp: 120, goalMinutes: 15 } as never);
  vi.mocked(getStreak).mockResolvedValue({ count: 0, longest: 4, lastDate: null } as never);
  vi.mocked(getNoteSettings).mockResolvedValue({ articlesAppUid: null, interestKeywords: [] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The pre-review switch: the only checkbox that is not one of the category choices.
const checkbox = () => container.querySelector('input[type="checkbox"]:not([name="categories"])') as HTMLInputElement;
const render = () => act(async () => root.render(createElement(ToastProvider, null, createElement(ProfilePage))));

it("shows the saved pre-review choice and explains it", async () => {
  vi.mocked(getPreReviewEnabled).mockResolvedValue(true);
  await render();
  expect(getPreReviewEnabled).toHaveBeenCalledWith("reader");
  expect(checkbox().checked).toBe(true);
  expect(container.textContent).toContain("Even a wrong guess gets you thinking before you find the answer");
});

it("saves the choice when toggled", async () => {
  await render();
  await act(async () => checkbox().click());
  expect(setPreReviewEnabled).toHaveBeenCalledWith("reader", true);
  expect(checkbox().checked).toBe(true);
  expect(container.querySelector('[role="status"]')?.textContent).toContain("Pre-review turned on");
});

it("keeps the old choice and shows the error when saving fails", async () => {
  vi.mocked(setPreReviewEnabled).mockRejectedValue(new Error("offline"));
  await render();
  await act(async () => checkbox().click());
  expect(checkbox().checked).toBe(false);
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("offline");
  expect(container.querySelector('[role="status"]')?.textContent).toBe("");
});

it("shows a load failure instead of a switch", async () => {
  vi.mocked(getPreReviewEnabled).mockRejectedValue(new Error("Missing permissions"));
  await render();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("Missing permissions");
  expect(checkbox()).toBeNull();
});

it("also offers the Discover settings", async () => {
  vi.mocked(getNoteSettings).mockResolvedValue({ articlesAppUid: "art-1", interestKeywords: ["woodworking"] });
  await render();
  expect(getNoteSettings).toHaveBeenCalledWith("reader");
  expect(container.textContent).toContain("Discover");
  expect(container.querySelector("input[aria-label='Articles account uid']")).not.toBeNull();
});

it("also offers the category choice", async () => {
  await render();
  expect(container.textContent).toContain("Categories");
  expect(getSelectedCategories).toHaveBeenCalledWith("reader");
});

it("shows the profile with the settings underneath, and Reset my data", async () => {
  await render();
  const text = container.textContent ?? "";
  expect(text).toContain("Reader");
  expect(text).toContain("Personal best");
  expect(text.indexOf("Personal best")).toBeLessThan(text.indexOf("Categories"));
  expect([...container.querySelectorAll("button")].some((b) => b.textContent === "Reset my data")).toBe(true);
});

const slider = () => container.querySelector("input[type='range'][aria-label='Speed reading speed']") as HTMLInputElement;
/** Moves the slider the way a browser does: `input` while dragging, `change` once let go. */
const drag = (value: string, release: boolean) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(slider(), value);
  slider().dispatchEvent(new Event("input", { bubbles: true }));
  if (release) slider().dispatchEvent(new Event("change", { bubbles: true }));
});

it("shows the reading speed on a slider while dragging, and saves only once let go", async () => {
  vi.mocked(getSpeedReadWpm).mockResolvedValue(450);
  await render();
  expect(slider().value).toBe("450");
  await drag("500", false);
  expect((container.querySelector("input[type='number']") as HTMLInputElement).value).toBe("500");
  expect(setSpeedReadWpm).not.toHaveBeenCalled();
  await drag("525", true);
  expect(setSpeedReadWpm).toHaveBeenCalledTimes(1);
  expect(setSpeedReadWpm).toHaveBeenCalledWith("reader", 525);
});

it("puts the slider back and shows the error when the speed cannot be saved", async () => {
  vi.mocked(setSpeedReadWpm).mockRejectedValue(new Error("Missing permissions"));
  await render();
  await drag("600", true);
  expect(slider().value).toBe("300");
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("Missing permissions");
});

const box = () => container.querySelector("input[type='number'][aria-label='Words per minute']") as HTMLInputElement;
const type = (value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(box(), value);
  box().dispatchEvent(new Event("input", { bubbles: true }));
});
const leave = () => act(async () => { box().dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });

it("saves an exact speed typed in the number box, and moves the slider to it", async () => {
  await render();
  await type("437");
  expect(setSpeedReadWpm).not.toHaveBeenCalled();
  await leave();
  expect(setSpeedReadWpm).toHaveBeenCalledWith("reader", 437);
  expect(slider().value).toBe("437");
});

it("refuses a typed speed outside the range and says what is allowed", async () => {
  await render();
  await type("50");
  await leave();
  expect(setSpeedReadWpm).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("from 100 to 1000");
});
