// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
import { getNoteSettingsAdmin, verifyIdToken } from "@/lib/firebase-admin";
import { ArticleNotFoundError, deleteArticle } from "@/lib/discover/turso";

vi.mock("@/lib/firebase-admin", () => ({ getAccessRequestAdmin: vi.fn(), verifyIdToken: vi.fn(), getNoteSettingsAdmin: vi.fn() }));
vi.mock("@/lib/discover/turso", async (orig) => ({ ...(await orig<typeof import("@/lib/discover/turso")>()), deleteArticle: vi.fn() }));

const request = (body: unknown, authorization = "Bearer token") => new Request("http://localhost/api/discover/delete-article", { method: "POST", headers: { authorization }, body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(verifyIdToken).mockResolvedValue({ uid: "me", superadmin: true } as unknown as Awaited<ReturnType<typeof verifyIdToken>>);
  vi.mocked(getNoteSettingsAdmin).mockResolvedValue({ articlesAppUid: "articles-uid", interestKeywords: [] });
  vi.mocked(deleteArticle).mockResolvedValue(undefined);
});

it("requires a signed-in user with access", async () => {
  expect((await POST(request({ articleId: 1 }, ""))).status).toBe(401);
  expect(deleteArticle).not.toHaveBeenCalled();
});

it.each(["nope", {}, { articleId: "5" }, { articleId: 0 }])("rejects a bad body (%j)", async (body) => {
  expect((await POST(request(body))).status).toBe(400);
  expect(deleteArticle).not.toHaveBeenCalled();
});

it("deletes from the articles account in the user's own settings, ignoring any uid in the body", async () => {
  const res = await POST(request({ articleId: 5, articlesAppUid: "someone-else" }));
  expect(res.status).toBe(200);
  expect(deleteArticle).toHaveBeenCalledWith("articles-uid", 5);
});

it("says so when the article is not the user's, and passes on any other failure in full", async () => {
  vi.mocked(deleteArticle).mockRejectedValueOnce(new ArticleNotFoundError(5));
  const missing = await POST(request({ articleId: 5 }));
  expect(missing.status).toBe(404);
  vi.mocked(deleteArticle).mockRejectedValueOnce(new Error("FOREIGN KEY constraint failed"));
  const failed = await POST(request({ articleId: 5 }));
  expect(failed.status).toBe(502);
  expect((await failed.json()).error).toBe("FOREIGN KEY constraint failed");
});
