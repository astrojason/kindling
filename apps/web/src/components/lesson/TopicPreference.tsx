"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { CATEGORIES, type CategoryKey } from "@/lib/categories";

/** "Show more / less of this": changes how often the lesson's category comes up, with a toast once it is saved. */
export function TopicPreference({ category, onMore, onLess, align = "center" }: { category: CategoryKey; onMore: () => Promise<void>; onLess: () => Promise<void>; align?: "center" | "start" }) {
  const [flashed, setFlashed] = useState<"more" | "less" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const topic = CATEGORIES[category];

  async function handle(kind: "more" | "less", action: () => Promise<void>) {
    setError(null);
    try {
      await action();
      setFlashed(kind);
      toast(kind === "more" ? `You'll see more ${topic} lessons.` : `You'll see fewer ${topic} lessons.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your preference.");
    }
  }

  return (
    <div>
      <p className="mb-3 text-[13.5px] text-fg-muted">Want more or less of {topic} in future lessons?</p>
      <div className={`flex gap-2.5 ${align === "center" ? "justify-center" : "justify-start"}`}>
        <button
          type="button"
          disabled={flashed === "less"}
          onClick={() => handle("less", onLess)}
          className="rounded-button border-2 border-border px-3.5 py-1.5 text-sm font-extrabold text-fg-muted transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {flashed === "less" ? "Got it" : "Show less of this"}
        </button>
        <button
          type="button"
          disabled={flashed === "more"}
          onClick={() => handle("more", onMore)}
          className="rounded-button bg-accent px-3.5 py-1.5 text-sm font-extrabold text-accent-fg transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {flashed === "more" ? "Got it" : "Show more of this"}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rust">{error}</p>}
    </div>
  );
}
