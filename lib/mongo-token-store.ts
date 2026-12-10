import { createHash } from "crypto";
import { getMongoClient } from "@/lib/mongodb";

const indexesReady = new Map<string, Promise<unknown>>();

/**
 * Hashes a one-time token before storing it in MongoDB so database dumps
 * cannot be used to complete pending signups or registrations.
 */
export function hashOpaqueToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Returns a MongoDB collection prepared with a TTL expiry index on `expiresAt`
 * and a unique index on `tokenHash`.
 */
export async function getPendingTokenCollection(collectionName: string) {
  const db = (await getMongoClient()).db();
  const collection = db.collection(collectionName);

  // MongoDB removes expired entries in a background pass (~60s); callers must
  // still query `expiresAt > now` so stale records cannot be claimed meanwhile.
  let ready = indexesReady.get(collectionName);
  if (!ready) {
    ready = Promise.all([
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      collection.createIndex({ tokenHash: 1 }, { unique: true }),
    ]).catch((error) => {
      indexesReady.delete(collectionName);
      throw error;
    });
    indexesReady.set(collectionName, ready);
  }
  await ready;
  return collection;
}
