"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/**
 * A piece of screen state kept in the URL's query string, so the screen can be bookmarked, shared and reloaded as it
 * is. Setting it replaces the current history entry (no Back step per keystroke); the default value leaves the
 * parameter out. Components using it need a `<Suspense>` boundary above them (see `useSearchParams`).
 */
export function useUrlParam(name: string, fallback = ""): [string, (value: string) => void] {
  const value = useSearchParams().get(name) ?? fallback;
  const set = useCallback((next: string) => {
    const url = new URL(window.location.href);
    if (next === fallback || next === "") url.searchParams.delete(name);
    else url.searchParams.set(name, next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [name, fallback]);
  return [value, set];
}
