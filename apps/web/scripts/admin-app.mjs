import { cert, getApps, initializeApp } from "firebase-admin/app";

/**
 * A firebase-admin app for the maintenance scripts. The project is named explicitly (GOOGLE_CLOUD_PROJECT) and is
 * also billed for quota, so a script never inherits whatever project the machine's credentials happen to carry.
 * A script that reads a second project names it too: `suffix` picks GOOGLE_CLOUD_PROJECT<suffix> and its key.
 *
 * @param {Record<string, string | undefined>} [env]
 */
export function getAdminApp(env = process.env, { name = "[DEFAULT]", suffix = "" } = {}) {
  const projectVar = `GOOGLE_CLOUD_PROJECT${suffix}`;
  const projectId = env[projectVar];
  if (!projectId) throw new Error(`Set ${projectVar} to the Firebase project this script should use, e.g. in apps/web/.env.local.`);
  // Quota always goes to the project being worked on, not to one only being read.
  env.GOOGLE_CLOUD_QUOTA_PROJECT = env.GOOGLE_CLOUD_PROJECT || projectId;
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;

  const keyVar = `FIREBASE_SERVICE_ACCOUNT_KEY${suffix}`;
  if (!env[keyVar]) return initializeApp({ projectId }, name);
  const account = JSON.parse(env[keyVar]);
  if (account.project_id && account.project_id !== projectId) {
    throw new Error(`${keyVar} belongs to ${account.project_id}, but ${projectVar} is ${projectId}.`);
  }
  return initializeApp({ credential: cert(account), projectId }, name);
}
