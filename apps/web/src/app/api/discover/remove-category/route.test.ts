// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
import { getNoteSettingsAdmin, verifyIdToken } from "@/lib/firebase-admin";
import { CategoryNotFoundError, removeArticleCategory } from "@/lib/discover/turso";

vi.mock("@/lib/firebase-admin", () => ({ getAccessRequestAdmin: vi.fn(), verifyIdToken: vi.fn(), getNoteSettingsAdmin: vi.fn() }));
vi.mock("@/lib/discover/turso", async (orig) => ({ ...(await orig<typeof import("@/lib/discover/turso")>()), removeArticleCategory: vi.fn() }));

const request = (body: unknown, authorization = "Bearer token") => new Request("http://localhost/api/discover/remove-category", { method: "POST", headers: { authorization }, body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(verifyIdToken).mockResolvedValue({ uid: "me", superadmin: true } as unknown as Awaited<ReturnType<typeof verifyIdToken>>);
  vi.mocked(getNoteSettingsAdmin).mockResolvedValue({ articlesAppUid: "articles-uid", interestKeywords: [] });
  vi.mocked(removeArticleCategory).mockResolvedValue(undefined);
});

it("requires a signed-in user with access", async () => {
  expect((await POST(request({ articleId: 5, name: "Cooking" }, ""))).status).toBe(401);
});

it.each(["nope", {}, { articleId: 5 }, { articleId: 5, name: "  " }, { articleId: "5", name: "Cooking" }])("rejects a bad body (%j)", async (body) => {
  expect((await POST(request(body))).status).toBe(400);
  expect(removeArticleCategory).not.toHaveBeenCalled();
});

it("takes the category off the article in the user's own articles account", async () => {
  const res = await POST(request({ articleId: 5, name: "Cooking", articlesAppUid: "someone-else" }));
  expect(res.status).toBe(200);
  expect(removeArticleCategory).toHaveBeenCalledWith("articles-uid", 5, "Cooking");
});

it("returns 404 with the reason when the category is not the user's", async () => {
  vi.mocked(removeArticleCategory).mockRejectedValueOnce(new CategoryNotFoundError("Cooking"));
  const res = await POST(request({ articleId: 5, name: "Cooking" }));
  expect(res.status).toBe(404);
  expect((await res.json()).error).toContain("Cooking");
});
