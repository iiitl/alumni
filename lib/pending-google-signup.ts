import { randomUUID } from "crypto";
import { getPendingTokenCollection, hashOpaqueToken } from "@/lib/mongo-token-store";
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

/** Stores the Google profile for an hour and returns the token for /setup-password. */
export async function savePendingGoogleSignup(
  signup: PendingGoogleSignup
): Promise<string> {
  const token = randomUUID();
  const now = new Date();
  const collection = await getPendingTokenCollection(COLLECTION);
  await collection.insertOne({
    tokenHash: hashOpaqueToken(token),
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
  const collection = await getPendingTokenCollection(COLLECTION);
  const doc = await collection.findOneAndDelete({
    tokenHash: hashOpaqueToken(token),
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
