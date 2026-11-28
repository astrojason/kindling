"use client";

import { useSyncExternalStore } from "react";

/** Tailwind's `lg` breakpoint, where the app switches to its desktop layouts. */
const DESKTOP = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the window is desktop-wide. For screens whose desktop layout is a different tree rather than restyled
 * markup, so stateful parts (read-aloud, games) are mounted once. The server render (and first paint) is the phone's.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => false);
}
