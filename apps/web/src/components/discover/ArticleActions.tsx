export type ArticleStage = "idle" | "marking" | "marking-read" | "fetching" | "writing";

const primary = "rounded-button border-2 border-accent bg-accent px-3 py-1.5 text-sm font-extrabold text-accent-fg hover:opacity-85 disabled:opacity-50";
const secondary = "rounded-button border-2 border-border px-3 py-1.5 text-sm font-extrabold text-fg-muted hover:border-accent disabled:opacity-50";

/** Make a note, mark read, skip, and delete (which the card confirms first); disabled while the card is working. */
export function ArticleActions({ stage, working, onMakeNote, onMarkRead, onSkip, onDelete }: { stage: ArticleStage; working: boolean; onMakeNote: () => void; onMarkRead: () => void; onSkip: () => void; onDelete: () => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={working} onClick={onMakeNote} className={primary}>{stage === "marking-read" ? "Marking it read…" : stage === "fetching" ? "Fetching the article…" : "Make a note"}</button>
      <button type="button" disabled={working} onClick={onMarkRead} className={secondary}>{stage === "marking" ? "Marking read…" : "Mark as read"}</button>
      <button type="button" disabled={working} onClick={onSkip} className={secondary}>Skip</button>
      <button type="button" disabled={working} onClick={onDelete} className={`${secondary} hover:border-rust hover:text-rust`}>Delete</button>
    </div>
  );
}
