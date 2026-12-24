"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DiscoverArticle } from "@random-knowledge/shared/discover";
import type { CreateNoteInput } from "@random-knowledge/shared/notes";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NoteForm } from "@/components/notes/NoteForm";
import { useArticleCard } from "@random-knowledge/shared/use-article-card";
import { ArticleActions } from "./ArticleActions";
import { ArticleDetails } from "./ArticleDetails";
import { ArticleCategories } from "./ArticleCategories";
import { useToast } from "@/components/Toast";
import { requestJson } from "@/lib/api-client";
import { createNote, incrementNotesStats } from "@/lib/notes-firestore";

const platform = {
  requestJson: (...args: Parameters<typeof requestJson>) => requestJson(...args),
  createNote: (...args: Parameters<typeof createNote>) => createNote(...args),
  incrementNotesStats: (...args: Parameters<typeof incrementNotesStats>) => incrementNotesStats(...args),
};
const errorClass = "whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all";

/**
 * One suggested article. "Make a note" opens the article in a new tab, records the read date in the articles app,
 * and opens the note form with the title, link and the article's text as "What did it say?" (saved text, or fetched
 * and saved by the server), for the user to write the rest themselves as they read.
 * "Mark as read" records it read and removes it; "Skip" only hides it until the feed reloads; "Delete" removes it from
 * the articles library for good, after a confirmation. Each category chip can be taken off the article.
 */
export function ArticleCard({ article, uid, getToken, onDone, onOpenArticle, onCategoryRemoved }: { article: DiscoverArticle; uid: string; getToken: () => Promise<string>; onDone: (articleId: number) => void; onOpenArticle: () => void; onCategoryRemoved: (articleId: number, category: string) => void }) {
  const router = useRouter();
  const toast = useToast();
  const card = useArticleCard(platform, { article, uid, getToken });
  const [confirming, setConfirming] = useState(false);
  const deleting = card.stage === "deleting";

  async function markAsRead() {
    if (await card.markAsRead()) onDone(article.id);
  }

  async function makeNote() {
    // Opened first, while still inside the click, so the browser does not block the new tab.
    if (/^https?:\/\//i.test(article.url)) {
      onOpenArticle();
      window.open(article.url, "_blank", "noopener,noreferrer");
    }
    await card.prepareNote();
  }

  async function save(input: CreateNoteInput) {
    const { id, notice } = await card.save(input);
    toast(notice);
    onDone(article.id);
    router.push(`/notes/${id}`);
  }

  async function deleteArticle() {
    if (!(await card.remove())) return;
    toast(`Deleted “${article.title}” from your articles.`);
    onDone(article.id);
  }

  return (
    // Always five rows (title, details, summary, keywords, actions), an empty one taking no height, so that on wide
    // screens the card shares its rows with the one beside it and their parts line up.
    <article className="rounded-sm border border-border p-3.5 lg:row-span-5 lg:grid lg:grid-rows-subgrid lg:gap-y-0">
      <a href={article.url} target="_blank" rel="noopener noreferrer" onClick={onOpenArticle} className="text-sm font-bold text-fg-strong underline-offset-2 hover:underline lg:justify-self-start">{article.title}</a>
      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-muted">
        {article.readingTime > 0 && <span>{article.readingTime} min</span>}
        <ArticleCategories articleId={article.id} title={article.title} categories={card.categories} getToken={getToken} onRemoved={(category) => {
          card.removeCategory(category);
          onCategoryRemoved(article.id, category);
        }} />
      </p>
      <ArticleDetails summary={article.summary} keywords={article.keywords} />

      <div>
        {card.error && !confirming && <pre role="alert" className={`mt-3 ${errorClass}`}>{card.error}</pre>}

        {card.stage === "writing" ? (
          <div className="mt-4 border-t border-border pt-4">
            <NoteForm initial={{ title: article.title, source_url: article.url, what_it_said: card.text ?? "" }} submitLabel="Save note" onSubmit={save} onCancel={card.closeForm} />
          </div>
        ) : (
          <ArticleActions stage={card.stage} working={card.working && !deleting} onMakeNote={() => void makeNote()} onMarkRead={() => void markAsRead()} onSkip={() => onDone(article.id)} onDelete={() => setConfirming(true)} />
        )}
        {confirming && (
          <ConfirmDialog
            title="Delete this article?"
            message={`“${article.title}” will be deleted from your articles library (articles.astrojason.com), with its read date, categories and any notes made there. This can't be undone. Notes you made in Kindling stay.`}
            confirmLabel="Delete article"
            busy={deleting}
            busyLabel="Deleting…"
            error={card.error}
            onConfirm={() => void deleteArticle()}
            onCancel={() => setConfirming(false)}
          />
        )}
      </div>
    </article>
  );
}
