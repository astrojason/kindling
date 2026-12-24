import { NextResponse } from "next/server";
import { deleteArticle } from "@/lib/discover/turso";
import { discoverFailure, readArticleRequest } from "@/lib/discover/route-helpers";

export const dynamic = "force-dynamic";

/** Deletes one of the user's articles from their articles.astrojason.com library, for good. */
export async function POST(request: Request) {
  const input = await readArticleRequest(request);
  if (input instanceof NextResponse) return input;
  const { articlesAppUid, articleId } = input;

  try {
    await deleteArticle(articlesAppUid, articleId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return discoverFailure(err, "deleting an article");
  }
}
