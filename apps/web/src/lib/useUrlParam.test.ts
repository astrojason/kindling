// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { goTo } from "@/test/navigation";
import { useUrlParam } from "./useUrlParam";

vi.mock("next/navigation", () => import("@/test/navigation"));

let container: HTMLElement;
let root: Root;

function Probe() {
  const [value, set] = useUrlParam("q", "recent");
  return createElement("div", null,
    createElement("span", null, value),
    createElement("button", { type: "button", "data-set": "tag", onClick: () => set("tag") }),
    createElement("button", { type: "button", "data-set": "recent", onClick: () => set("recent") }));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("reads the value from the query string, or the default when it is absent", async () => {
  goTo("/notes?q=strength");
  await act(async () => root.render(createElement(Probe)));
  expect(container.textContent).toBe("strength");
  goTo("/notes");
  await act(async () => {});
  expect(container.textContent).toBe("recent");
});

it("writes the value into the URL without adding a history entry, and drops it at the default", async () => {
  goTo("/notes?tag=physics");
  const length = window.history.length;
  await act(async () => root.render(createElement(Probe)));
  await act(async () => container.querySelector<HTMLButtonElement>("[data-set=tag]")!.click());
  expect(window.location.search).toBe("?tag=physics&q=tag");
  expect(container.textContent).toBe("tag");
  await act(async () => container.querySelector<HTMLButtonElement>("[data-set=recent]")!.click());
  expect(window.location.search).toBe("?tag=physics");
  expect(window.history.length).toBe(length);
});
