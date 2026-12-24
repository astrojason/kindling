#!/usr/bin/env node
// READ-ONLY inventory of the three Firebase projects involved in the Kindling migration.
// Prints collection names, document counts, and field NAMES (never values), plus Auth user
// counts by provider. Writes nothing anywhere. Run from apps/web with:
//   npm run migrate:inventory
//
// Needs GOOGLE_CLOUD_PROJECT (kindling-505ce), GOOGLE_CLOUD_PROJECT_RANDOM_KNOWLEDGE (random-knowledge-ea232) and
// GOOGLE_CLOUD_PROJECT_COMMON_BOOK (recall-4899d), each with its FIREBASE_SERVICE_ACCOUNT_KEY…, in .env.local.
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { inventoryAuth, inventoryFirestore } from "./inventory-report.mjs";
import { connect, PROJECTS } from "./projects.mjs";

let failed = false;
for (const { name, role } of PROJECTS) {
  console.log(`\n== ${name} (${role})`);
  try {
    const app = connect(name);
    console.log(`  project: ${app.options.projectId}`);
    await inventoryAuth(getAuth(app));
    await inventoryFirestore(getFirestore(app));
  } catch (err) {
    console.error(`  FAILED: ${err instanceof Error ? err.stack : err}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
