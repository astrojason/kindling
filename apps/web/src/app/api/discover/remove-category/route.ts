import { NextResponse } from "next/server";
import { removeArticleCategory } from "@/lib/discover/turso";
import { authorizeDiscover, discoverFailure, parseArticleId } from "@/lib/discover/route-helpers";

export const dynamic = "force-dynamic";

/** Takes one category off one of the user's articles in articles.astrojason.com (the article and the category stay). */
export async function POST(request: Request) {
  const authorized = await authorizeDiscover(request);
  if (authorized instanceof NextResponse) return authorized;

  let body: { articleId?: unknown; name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const articleId = parseArticleId(body?.articleId);
  if (articleId === null) return NextResponse.json({ error: "articleId must be a positive whole number" }, { status: 400 });
  const name = typeof body?.name === "string" ? body.name : "";
  if (!name.trim()) return NextResponse.json({ error: "name must be the category's name" }, { status: 400 });

  try {
    await removeArticleCategory(authorized.articlesAppUid, articleId, name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return discoverFailure(err, "taking a category off an article");
  }
}
