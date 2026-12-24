import { readJsonBody } from "@/lib/request-body";
import { NextResponse } from "next/server";
import { authorizeAppUser } from "@/lib/api-auth";
import { getNoteSettingsAdmin } from "@/lib/firebase-admin";
import { ArticleNotFoundError, CategoryNotFoundError, NotInCategoryError } from "./turso";

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Signs the request in and loads the Discover settings from the user's own users/{uid} doc. The articles
 * account and keywords always come from there, never from the request, so one user cannot read or change
 * another's articles by passing a different uid.
 */
export async function authorizeDiscover(request: Request): Promise<NextResponse | { uid: string; articlesAppUid: string; interestKeywords: string[] }> {
  const authorized = await authorizeAppUser(request);
  if (authorized instanceof NextResponse) return authorized;

  let settings;
  try {
    settings = await getNoteSettingsAdmin(authorized.uid);
  } catch (err) {
    console.error("Discover: could not read the user's settings", err);
    return NextResponse.json({ error: `Could not read your settings: ${message(err)}` }, { status: 502 });
  }
  if (!settings.articlesAppUid) return NextResponse.json({ error: "Set your articles account in Settings before using Discover." }, { status: 400 });
  return { uid: authorized.uid, articlesAppUid: settings.articlesAppUid, interestKeywords: settings.interestKeywords };
}

/** A positive whole number from a JSON body field, or null. */
export function parseArticleId(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

/** Maps a failure from the articles database to a response that carries its real message. */
export function discoverFailure(err: unknown, action: string): NextResponse {
  if (err instanceof ArticleNotFoundError || err instanceof CategoryNotFoundError || err instanceof NotInCategoryError) return NextResponse.json({ error: err.message }, { status: 404 });
  console.error(`Discover: ${action} failed`, err);
  return NextResponse.json({ error: message(err) }, { status: 502 });
}

interface ArticleRequest<Body> {
  articlesAppUid: string;
  articleId: number;
  body: Body;
}

/** The checks every per-article route starts with: who is asking, a JSON body, and which article. */
export async function readArticleRequest<Body extends object = object>(request: Request): Promise<ArticleRequest<Body> | NextResponse> {
  const authorized = await authorizeDiscover(request);
  if (authorized instanceof NextResponse) return authorized;
  const body = await readJsonBody<Body & { articleId?: unknown }>(request);
  if (body instanceof NextResponse) return body;
  const articleId = parseArticleId(body?.articleId);
  if (articleId === null) return NextResponse.json({ error: "articleId must be a positive whole number" }, { status: 400 });
  return { articlesAppUid: authorized.articlesAppUid, articleId, body };
}
