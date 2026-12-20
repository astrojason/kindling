"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import type { useRouter } from "next/navigation";
import { ErrorView } from "@/components/lesson/ErrorView";
import { LoadingView } from "@/components/lesson/LoadingView";
import type { LessonRoute } from "@/lib/lesson-route";

/** Opens the lesson the URL names once it is ready, and sends a lesson from another day to its saved page. */
export function useLessonRoute(route: LessonRoute, openLesson: (key: string) => Promise<void>, router: ReturnType<typeof useRouter>) {
  const opening = useRef<string | null>(null);
  const key = "key" in route ? route.key : null;
  useEffect(() => {
    if (route.kind === "past" && key) router.replace(`/lesson/${encodeURIComponent(key)}`);
    if (route.kind === "open" && key && opening.current !== key) {
      opening.current = key;
      void openLesson(key).finally(() => {
        opening.current = null;
      });
    }
  }, [route.kind, key, openLesson, router]);
}

/** What stands in for the lesson while the URL's lesson opens, is still being made, failed, or isn't in today's plan. */
export function routeNotice(route: LessonRoute, onRetry: () => void): ReactNode {
  if (route.kind === "open" || route.kind === "past") return <LoadingView text="Opening the lesson" />;
  if (route.kind === "preparing") return <LoadingView text="Getting this lesson ready" />;
  if (route.kind === "failed") return <ErrorView message={route.error} onRetry={onRetry} />;
  if (route.kind === "missing") {
    return (
      <p className="py-12 text-center text-sm text-fg-muted">
        That lesson isn&apos;t part of today&apos;s plan. <Link href="/" className="font-bold text-accent underline underline-offset-2">Back to Today</Link>
      </p>
    );
  }
  return null;
}
