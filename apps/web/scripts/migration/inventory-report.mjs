// What inventory.mjs prints about one project: collection names, counts, field NAMES (never values) and Auth totals.

/** Field names seen across up to `limit` docs, so optional fields still show up. */
async function fieldNames(collectionRef, limit = 25) {
  const snap = await collectionRef.limit(limit).get();
  const names = new Set();
  for (const doc of snap.docs) for (const key of Object.keys(doc.data())) names.add(key);
  return [...names].sort();
}

async function count(collectionRef) {
  return (await collectionRef.count().get()).data().count;
}

async function rootCollections(db) {
  const roots = await db.listCollections();
  if (roots.length === 0) console.log("  (no Firestore collections)");
  for (const col of roots) {
    console.log(`  ${col.id}: ${await count(col)} docs; fields: ${(await fieldNames(col)).join(", ") || "-"}`);
  }
}

/** Adds one user's subcollection to the running totals. */
async function addToTally(tally, sub) {
  const entry = tally.get(sub.id) ?? { docs: 0, users: 0, fields: new Set() };
  entry.docs += await count(sub);
  entry.users += 1;
  for (const field of await fieldNames(sub, 5)) entry.fields.add(field);
  tally.set(sub.id, entry);
}

/** Per-user subcollections live under users/{uid}; tallies them across all users. */
async function userCollections(db) {
  const tally = new Map();
  for (const userRef of await db.collection("users").listDocuments()) {
    for (const sub of await userRef.listCollections()) await addToTally(tally, sub);
  }
  for (const [id, entry] of [...tally].sort()) {
    console.log(`  users/*/${id}: ${entry.docs} docs across ${entry.users} users; fields: ${[...entry.fields].sort().join(", ")}`);
  }
}

export async function inventoryFirestore(db) {
  await rootCollections(db);
  await userCollections(db);
}

async function allUsers(auth) {
  const users = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    users.push(...page.users);
    pageToken = page.pageToken;
  } while (pageToken);
  return users;
}

export async function inventoryAuth(auth) {
  const users = await allUsers(auth);
  const providers = new Map();
  for (const user of users) {
    for (const { providerId } of user.providerData) providers.set(providerId, (providers.get(providerId) ?? 0) + 1);
  }
  const withClaims = users.filter((user) => Object.keys(user.customClaims ?? {}).length).length;
  const byProvider = [...providers].map(([id, n]) => `${id}=${n}`).join(", ") || "none";
  console.log(`  Auth users: ${users.length} (${byProvider}); with custom claims: ${withClaims}`);
}
