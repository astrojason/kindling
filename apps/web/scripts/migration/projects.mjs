import { getAdminApp } from "../admin-app.mjs";

/** The three projects of the Kindling migration, each named by its own environment variables. */
export const PROJECTS = [
  { name: "random-knowledge", role: "source", suffix: "_RANDOM_KNOWLEDGE" },
  { name: "commonbook", role: "source", suffix: "_COMMON_BOOK" },
  { name: "kindling", role: "target", suffix: "" },
];

/** The admin app for one of them; a migration script always needs that project's service account key. */
export function connect(name, env = process.env) {
  const { suffix } = PROJECTS.find((project) => project.name === name);
  const keyVar = `FIREBASE_SERVICE_ACCOUNT_KEY${suffix}`;
  if (!env[keyVar]) throw new Error(`Missing ${keyVar} in apps/web/.env.local`);
  return getAdminApp(env, { name, suffix });
}
