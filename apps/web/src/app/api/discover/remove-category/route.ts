import { NextResponse } from "next/server";
import { removeArticleCategory } from "@/lib/discover/turso";
import { discoverFailure, readArticleRequest } from "@/lib/discover/route-helpers";

export const dynamic = "force-dynamic";

/** Takes one category off one of the user's articles in articles.astrojason.com (the article and the category stay). */
export async function POST(request: Request) {
  const input = await readArticleRequest<{ name?: unknown }>(request);
  if (input instanceof NextResponse) return input;
  const { articlesAppUid, articleId, body } = input;
  const name = typeof body?.name === "string" ? body.name : "";
  if (!name.trim()) return NextResponse.json({ error: "name must be the category's name" }, { status: 400 });

  try {
    await removeArticleCategory(articlesAppUid, articleId, name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return discoverFailure(err, "taking a category off an article");
  }
}
