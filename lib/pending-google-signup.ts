import { createHash, randomUUID } from "crypto";
import { getMongoClient } from "@/lib/mongodb";
import { isIiitlEmail, normalizeEmail } from "@/lib/auth-utils";

/**
 * A Google sign-in from someone without an account yet. It waits here, behind
 * a one-time token, until they set a password on /setup-password.
 */
export type PendingGoogleSignup = {
  email: string;
  googleAccountId: string;
  name?: string;
  image?: string;
};

const COLLECTION = "pending_google_signups";
const LIFETIME_MS = 60 * 60 * 1000;

/** Only a hash of the token is stored, so a database dump can't finish a signup. */
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

let indexesReady: Promise<unknown> | null = null;

async function pendingSignups() {
  const db = (await getMongoClient()).db();
  const collection = db.collection(COLLECTION);
  // MongoDB deletes expired entries itself; claims also check the expiry,
  // since that cleanup only runs about once a minute. Without the expiry
  // index, unclaimed profiles would never be deleted, so nothing is stored.
  indexesReady ??= Promise.all([
    collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    collection.createIndex({ tokenHash: 1 }, { unique: true }),
  ]).catch((error) => {
    indexesReady = null;
    throw error;
  });
  await indexesReady;
  return collection;
}

/** Stores the Google profile for an hour and returns the token for /setup-password. */
export async function savePendingGoogleSignup(
  signup: PendingGoogleSignup
): Promise<string> {
  const token = randomUUID();
  const now = new Date();
  await (await pendingSignups()).insertOne({
    tokenHash: hashToken(token),
    ...signup,
    createdAt: now,
    expiresAt: new Date(now.getTime() + LIFETIME_MS),
  });
  return token;
}

/**
 * Takes the pending signup for a token, once: a second claim, or one after the
 * hour is up, gets null. Null also when the stored data isn't a valid signup.
 */
export async function claimPendingGoogleSignup(
  token: string
): Promise<PendingGoogleSignup | null> {
  const doc = await (await pendingSignups()).findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!doc) return null;

  const email = normalizeEmail(doc.email);
  if (!isIiitlEmail(email) || typeof doc.googleAccountId !== "string" || !doc.googleAccountId) {
    return null;
  }
  return {
    email,
    googleAccountId: doc.googleAccountId,
    name: typeof doc.name === "string" ? doc.name : undefined,
    image: typeof doc.image === "string" ? doc.image : undefined,
  };
}
