import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import type { PlanItem } from "@/lib/lesson-plan";
import { lessonHref } from "@/lib/lesson-route";

function status(item: PlanItem): string {
  if (item.done) return "Done";
  if (item.status === "ready") return item.minutes ? `${item.minutes} min` : "Ready";
  if (item.status === "error") return "Failed";
  return item.status === "generating" ? "Preparing…" : "Queued";
}

/** Today's lessons beside the open one: each ready lesson links to itself, the rest say how far along they are. */
export function PlanList({ plan, currentKey }: { plan: PlanItem[]; currentKey: string }) {
  if (plan.length < 2) return null;
  return (
    <section aria-label="Today's plan">
      <h2 className="mb-2 text-xs font-black tracking-[0.1em] text-fg-muted">TODAY&apos;S PLAN</h2>
      <ul className="flex flex-col border-t border-border">
        {plan.map((item) => {
          const current = item.key === currentKey;
          const label = item.title ?? (item.category ? CATEGORIES[item.category] : `Lesson ${item.slot}`);
          const inner = (
            <>
              <span className="w-5 text-xs font-black text-accent">{item.done ? "✓" : `0${item.slot}`}</span>
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <span className={`whitespace-nowrap text-xs ${item.status === "error" ? "text-rust" : "text-fg-muted"}`}>{current ? "Open" : status(item)}</span>
            </>
          );
          const row = "flex items-center gap-2.5 border-b border-border px-1 py-2.5 text-sm font-bold";
          return (
            <li key={item.key} className="odd:bg-gray-500/10 transition-colors">
              {item.status === "ready" && !current ? (
                <Link href={lessonHref(item.key)} className={`${row} text-fg-strong hover:bg-accent-soft`}>{inner}</Link>
              ) : (
                <span aria-current={current ? "page" : undefined} className={`${row} ${current ? "bg-accent-soft text-accent" : "text-fg-muted"}`}>{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
