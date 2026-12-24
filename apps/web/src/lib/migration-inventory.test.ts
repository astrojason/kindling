import { afterEach, expect, it, vi } from "vitest";
import { inventoryAuth, inventoryFirestore } from "../../scripts/migration/inventory-report.mjs";

const log = vi.spyOn(console, "log").mockImplementation(() => {});
afterEach(() => log.mockClear());
const printed = () => log.mock.calls.map(([line]) => line);

const collection = (id: string, docs: object[]) => ({
  id,
  limit: () => ({ get: async () => ({ docs: docs.map((data) => ({ data: () => data })) }) }),
  count: () => ({ get: async () => ({ data: () => ({ count: docs.length }) }) }),
});
const db = (roots: ReturnType<typeof collection>[], users: ReturnType<typeof collection>[][]) => ({
  listCollections: async () => roots,
  collection: () => ({ listDocuments: async () => users.map((subs) => ({ listCollections: async () => subs })) }),
});

it("prints each collection's count and field names, never values, and tallies per-user ones", async () => {
  await inventoryFirestore(db([collection("notes", [{ title: "secret" }, { tag: "x" }]), collection("empty", [])], [
    [collection("lessons", [{ body: "a" }])],
    [collection("lessons", [{ title: "b" }, { body: "c" }])],
  ]));
  expect(printed()).toEqual([
    "  notes: 2 docs; fields: tag, title",
    "  empty: 0 docs; fields: -",
    "  users/*/lessons: 3 docs across 2 users; fields: body, title",
  ]);
});

it("says when there are no collections", async () => {
  await inventoryFirestore(db([], []));
  expect(printed()).toEqual(["  (no Firestore collections)"]);
});

it("counts accounts by provider and custom claims across pages", async () => {
  const google = { providerData: [{ providerId: "google.com" }] };
  const listUsers = vi.fn()
    .mockResolvedValueOnce({ users: [{ ...google, customClaims: { admin: true } }, google], pageToken: "next" })
    .mockResolvedValueOnce({ users: [{ providerData: [], customClaims: {} }] });
  await inventoryAuth({ listUsers });
  expect(printed()).toEqual(["  Auth users: 3 (google.com=2); with custom claims: 1"]);
});

it("says when nobody has a provider", async () => {
  await inventoryAuth({ listUsers: vi.fn().mockResolvedValue({ users: [] }) });
  expect(printed()).toEqual(["  Auth users: 0 (none); with custom claims: 0"]);
});
