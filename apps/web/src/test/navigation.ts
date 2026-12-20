// fallow-ignore-file unused-export
// (consumed through `vi.mock("next/navigation", () => import("@/test/navigation"))`, which static analysis cannot follow)
// A stand-in for `next/navigation` in component tests: the URL lives in happy-dom's `window.location`, and
// `useSearchParams` / `usePathname` re-render on `history.pushState` / `replaceState`, as Next's router does.
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let patched = false;

function patchHistory() {
  if (patched) return;
  patched = true;
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method].bind(window.history);
    window.history[method] = (...args: Parameters<History["pushState"]>) => {
      original(...args);
      listeners.forEach((listener) => listener());
    };
  }
  window.addEventListener("popstate", () => listeners.forEach((listener) => listener()));
}

function subscribe(listener: () => void) {
  patchHistory();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Server rendering (renderToStaticMarkup in a node test) has no window: it renders at the site root.
const href = () => (typeof window === "undefined" ? "http://localhost/" : window.location.href);

export function useSearchParams(): URLSearchParams {
  const current = useSyncExternalStore(subscribe, href, href);
  return new URL(current).searchParams;
}

export function usePathname(): string {
  const current = useSyncExternalStore(subscribe, href, href);
  return new URL(current).pathname;
}

export const routerCalls: { push: string[]; replace: string[] } = { push: [], replace: [] };

const router = {
  push: (url: string) => { routerCalls.push.push(url); window.history.pushState(null, "", url); },
  replace: (url: string) => { routerCalls.replace.push(url); window.history.replaceState(null, "", url); },
  back: () => window.history.back(),
  refresh: () => {},
  prefetch: () => {},
};

export function useRouter() {
  return router;
}

/** Puts the test at `url` (path and query) and clears the recorded router calls. */
export function goTo(url: string) {
  routerCalls.push = [];
  routerCalls.replace = [];
  window.history.replaceState(null, "", url);
}
