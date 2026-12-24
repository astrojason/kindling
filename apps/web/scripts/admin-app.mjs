import { cert, getApps, initializeApp } from "firebase-admin/app";

/**
 * The firebase-admin app for the maintenance scripts. The project is named explicitly (GOOGLE_CLOUD_PROJECT) and is
 * also billed for quota, so a script never inherits whatever project the machine's credentials happen to carry.
 */
export function getAdminApp(env = process.env) {
  const projectId = env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) throw new Error("Set GOOGLE_CLOUD_PROJECT to the Firebase project this script should change, e.g. in apps/web/.env.local.");
  env.GOOGLE_CLOUD_QUOTA_PROJECT = projectId;
  if (getApps().length) return getApps()[0];
  const raw = env.FIREBASE_SERVICE_ACCOUNT_KEY;
  return initializeApp(raw ? { credential: cert(JSON.parse(raw)), projectId } : { projectId });
}
