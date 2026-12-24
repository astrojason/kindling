import { beforeEach, expect, it, vi } from "vitest";
import { getAdminApp } from "../../scripts/admin-app.mjs";

const apps: { name: string }[] = [];
const initializeApp = vi.fn((options: object, name = "[DEFAULT]") => {
  const app = { name, options };
  apps.push(app);
  return app;
});
vi.mock("firebase-admin/app", () => ({ getApps: () => apps, initializeApp: (...args: [object, string?]) => initializeApp(...args), cert: (account: object) => ({ account }) }));

const key = (projectId: string) => JSON.stringify({ project_id: projectId });
beforeEach(() => {
  apps.length = 0;
  initializeApp.mockClear();
});

it("refuses to run without a named project", () => {
  expect(() => getAdminApp({})).toThrow("GOOGLE_CLOUD_PROJECT");
  expect(initializeApp).not.toHaveBeenCalled();
});

it("names the project and bills it for quota", () => {
  const env: Record<string, string> = { GOOGLE_CLOUD_PROJECT: "kindling" };
  getAdminApp(env);
  expect(initializeApp).toHaveBeenCalledWith({ projectId: "kindling" }, "[DEFAULT]");
  expect(env.GOOGLE_CLOUD_QUOTA_PROJECT).toBe("kindling");
});

it("connects a second, named project from its own variables", () => {
  const env: Record<string, string> = { GOOGLE_CLOUD_PROJECT: "kindling", GOOGLE_CLOUD_PROJECT_OLD: "old", FIREBASE_SERVICE_ACCOUNT_KEY_OLD: key("old") };
  getAdminApp(env);
  const old = getAdminApp(env, { name: "old", suffix: "_OLD" });
  expect(old.options).toMatchObject({ projectId: "old" });
  expect(getAdminApp(env, { name: "old", suffix: "_OLD" })).toBe(old);
  expect(env.GOOGLE_CLOUD_QUOTA_PROJECT).toBe("kindling");
});

it("refuses a key that belongs to a different project", () => {
  const env = { GOOGLE_CLOUD_PROJECT: "kindling", FIREBASE_SERVICE_ACCOUNT_KEY: key("someone-else") };
  expect(() => getAdminApp(env)).toThrow("someone-else");
  expect(initializeApp).not.toHaveBeenCalled();
});
