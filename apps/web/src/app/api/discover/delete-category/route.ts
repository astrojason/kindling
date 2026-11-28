import { NextResponse } from "next/server";
import { deleteCategory } from "@/lib/discover/turso";
import { authorizeDiscover, discoverFailure } from "@/lib/discover/route-helpers";

export const dynamic = "force-dynamic";

/** Deletes one of the user's categories in articles.astrojason.com, taking it off every article (the articles stay). */
export async function POST(request: Request) {
  const authorized = await authorizeDiscover(request);
  if (authorized instanceof NextResponse) return authorized;

  let body: { name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!name.trim()) return NextResponse.json({ error: "name must be the category's name" }, { status: 400 });

  try {
    await deleteCategory(authorized.articlesAppUid, name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return discoverFailure(err, "deleting a category");
  }
}
