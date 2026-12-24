import { NextResponse } from "next/server";
import { markArticleRead } from "@/lib/discover/turso";
import { discoverFailure, readArticleRequest } from "@/lib/discover/route-helpers";

export const dynamic = "force-dynamic";

/** Marks one of the user's articles as read (used for both "skip" and after it becomes a note). */
export async function POST(request: Request) {
  const input = await readArticleRequest(request);
  if (input instanceof NextResponse) return input;
  const { articlesAppUid, articleId } = input;

  try {
    await markArticleRead(articlesAppUid, articleId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return discoverFailure(err, "marking an article read");
  }
}
