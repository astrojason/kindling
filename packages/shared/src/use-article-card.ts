import { useState } from "react";
import type { DiscoverArticle } from "./discover";
import type { CreateNoteInput } from "./notes";

export type ArticleStage = "idle" | "deleting" | "marking" | "marking-read" | "fetching" | "writing";

/** What differs between web and mobile. */
export interface ArticlePlatform {
  requestJson: (path: string, token: string, init: { method: string; body: string }) => Promise<unknown>;
  createNote: (uid: string, input: CreateNoteInput) => Promise<string>;
  incrementNotesStats: (uid: string, delta: { total_notes: number }) => Promise<unknown>;
}

interface Options {
  article: DiscoverArticle;
  uid: string;
  getToken: () => Promise<string>;
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

function useArticleRequests(platform: ArticlePlatform, { article, getToken }: Options) {
  return async (action: "mark-read" | "ingest" | "delete-article") =>
    platform.requestJson(`/api/discover/${action}`, await getToken(), { method: "POST", body: JSON.stringify({ articleId: article.id }) });
}

/**
 * What can be done with one suggested article. Preparing a note records the read date in the articles app and gets
 * the article's text for "What did it say?". Marking as read records it; deleting removes it from the library.
 * Every failure is kept in `error`; the actions resolve whether they worked.
 */
export function useArticleCard(platform: ArticlePlatform, options: Options) {
  const { article, uid } = options;
  const [stage, setStage] = useState<ArticleStage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [readRecorded, setReadRecorded] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [categories, setCategories] = useState(article.categories);
  const request = useArticleRequests(platform, options);

  function report(context: string, err: unknown, shown: string) {
    console.error(context, err);
    setError(shown);
  }

  async function run(busy: ArticleStage, action: "mark-read" | "delete-article", failure: { context: string; prefix: string }) {
    setStage(busy);
    setError(null);
    try {
      await request(action);
      return true;
    } catch (err) {
      report(failure.context, err, `${failure.prefix}${message(err)}`);
      setStage("idle");
      return false;
    }
  }

  const markAsRead = () => run("marking", "mark-read", { context: "Failed to mark an article read", prefix: "" });
  const remove = () => run("deleting", "delete-article", { context: "Failed to delete an article", prefix: "Could not delete the article: " });

  async function recordRead() {
    if (readRecorded) return true;
    const recorded = await run("marking-read", "mark-read", { context: "Failed to record the article's read date", prefix: "Could not mark the article read: " });
    if (recorded) setReadRecorded(true);
    return recorded;
  }

  async function fetchText() {
    if (text !== null) return;
    setStage("fetching");
    try {
      setText(((await request("ingest")) as { content: string }).content);
    } catch (err) {
      // Not a dead end: the form still opens, and the text can be pasted into "What did it say?".
      report("Failed to fetch an article's text", err, `Could not fetch the article's text: ${message(err)}`);
    }
  }

  /** Resolves true once the note form is open. */
  async function prepareNote() {
    setError(null);
    if (!(await recordRead())) return false;
    await fetchText();
    setStage("writing");
    return true;
  }

  /** Saves the note; resolves its id and what to tell the person. Throws when the note itself could not be saved. */
  async function save(input: CreateNoteInput) {
    const id = await platform.createNote(uid, input);
    try {
      await platform.incrementNotesStats(uid, { total_notes: 1 });
    } catch (err) {
      console.error("Failed to update the notes count", err);
      return { id, notice: `Note saved, but its count could not be updated: ${message(err)}.` };
    }
    return { id, notice: "Note saved." };
  }

  return {
    stage,
    error,
    text,
    categories,
    working: stage !== "idle" && stage !== "writing",
    removeCategory: (category: string) => setCategories((all) => all.filter((c) => c !== category)),
    closeForm: () => setStage("idle"),
    openFailed: (err: unknown) => report("Could not open the article", err, `Could not open the article: ${message(err)}`),
    markAsRead,
    remove,
    prepareNote,
    save,
  };
}
