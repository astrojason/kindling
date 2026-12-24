import { beforeEach, expect, it, vi } from "vitest";
import { CATEGORY_KEYS } from "./categories";
import { getDailyGenerationContextAdmin, getNoteSettingsAdmin, listAdminUserIds } from "./firebase-admin";

const docs = new Map<string, Record<string, unknown>>();
const listUsers = vi.fn();
const collection = (path: string) => ({ doc: (id: string) => doc(`${path}/${id}`) });
const doc = (path: string) => ({
  collection: (name: string) => collection(`${path}/${name}`),
  get: async () => ({ exists: docs.has(path), data: () => docs.get(path) }),
});

vi.mock("firebase-admin/app", () => ({ getApps: () => [{}], initializeApp: vi.fn(), cert: vi.fn() }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => ({ listUsers }) }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: () => ({ collection }), FieldValue: {} }));

beforeEach(() => docs.clear());

it("lists the accounts holding the admin claim, across pages", async () => {
  listUsers
    .mockResolvedValueOnce({ users: [{ uid: "a", customClaims: { admin: true } }, { uid: "b" }], pageToken: "next" })
    .mockResolvedValueOnce({ users: [{ uid: "c", customClaims: { superadmin: true } }] });
  await expect(listAdminUserIds()).resolves.toEqual(["a"]);
});

it("gives a new account default weights, no history and every category", async () => {
  const context = await getDailyGenerationContextAdmin("new", "2026-12-01");
  expect(context).toMatchObject({ existingLesson: null, history: [], selectedCategories: CATEGORY_KEYS });
  expect(context.weights[CATEGORY_KEYS[0]]).toBeDefined();
});

it("reads the account's weights, history and chosen categories", async () => {
  docs.set("users/u1/meta/weights", { nature: 9 });
  docs.set("users/u1/meta/history", { entries: [{ date: "2026-11-30", title: "Tides", category: "nature" }] });
  docs.set("users/u1/meta/categories", { selected: ["nature", "not-a-category"] });
  const context = await getDailyGenerationContextAdmin("u1", "2026-12-01");
  expect(context.selectedCategories).toEqual(["nature"]);
  expect(context.history).toHaveLength(1);
  expect(context.weights.nature).toBe(9);
});

it("reads only well-formed Discover settings", async () => {
  await expect(getNoteSettingsAdmin("none")).resolves.toEqual({ articlesAppUid: null, interestKeywords: [] });
  docs.set("users/u1", { articlesAppUid: "articles", interestKeywords: ["wood", 3] });
  await expect(getNoteSettingsAdmin("u1")).resolves.toEqual({ articlesAppUid: "articles", interestKeywords: ["wood"] });
});
