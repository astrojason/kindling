import Link from "next/link";
import { upNext } from "@random-knowledge/shared/plan-summary";
import { LoadingView } from "@/components/lesson/LoadingView";
import type { PlanItem } from "@/lib/lesson-plan";
import { lessonHref } from "@/lib/lesson-route";

/** After a lesson: a link to the next ready lesson of today's plan, or a spinner while the next one is still being made. */
export function NextLessonPrompt({ plan, currentKey }: { plan: PlanItem[]; currentKey: string }) {
  const { next, waiting } = upNext(plan, currentKey);
  if (!next && !waiting) return null;
  return (
    <div className="mb-4 rounded-md bg-accent-soft p-4 text-center">
      <p className="mb-2 text-sm font-extrabold text-fg-strong">{next ? "Keep going with today’s plan" : "Your next lesson is being prepared…"}</p>
      {next ? (
        <Link href={lessonHref(next.key)} className="inline-block rounded-button bg-accent px-4 py-2 text-sm font-extrabold text-accent-fg">
          Next lesson: {next.title}
        </Link>
      ) : (
        <LoadingView text="Preparing" />
      )}
    </div>
  );
}
