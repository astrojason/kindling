// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
import { getNoteSettingsAdmin, verifyIdToken } from "@/lib/firebase-admin";
import { CategoryNotFoundError, deleteCategory } from "@/lib/discover/turso";

vi.mock("@/lib/firebase-admin", () => ({ getAccessRequestAdmin: vi.fn(), verifyIdToken: vi.fn(), getNoteSettingsAdmin: vi.fn() }));
vi.mock("@/lib/discover/turso", async (orig) => ({ ...(await orig<typeof import("@/lib/discover/turso")>()), deleteCategory: vi.fn() }));

const request = (body: unknown, authorization = "Bearer token") => new Request("http://localhost/api/discover/delete-category", { method: "POST", headers: { authorization }, body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(verifyIdToken).mockResolvedValue({ uid: "me", superadmin: true } as unknown as Awaited<ReturnType<typeof verifyIdToken>>);
  vi.mocked(getNoteSettingsAdmin).mockResolvedValue({ articlesAppUid: "articles-uid", interestKeywords: [] });
  vi.mocked(deleteCategory).mockResolvedValue(undefined);
});

it("requires a signed-in user with access", async () => {
  expect((await POST(request({ name: "Cooking" }, ""))).status).toBe(401);
});

it.each(["nope", {}, { name: "" }, { name: "   " }, { name: 3 }])("rejects a bad body (%j)", async (body) => {
  expect((await POST(request(body))).status).toBe(400);
  expect(deleteCategory).not.toHaveBeenCalled();
});

it("deletes the named category from the user's own articles account", async () => {
  const res = await POST(request({ name: "Cooking", articlesAppUid: "someone-else" }));
  expect(res.status).toBe(200);
  expect(deleteCategory).toHaveBeenCalledWith("articles-uid", "Cooking");
});

it("returns 404 for a category the user does not have", async () => {
  vi.mocked(deleteCategory).mockRejectedValueOnce(new CategoryNotFoundError("Cooking"));
  const res = await POST(request({ name: "Cooking" }));
  expect(res.status).toBe(404);
  expect((await res.json()).error).toContain("Cooking");
});
