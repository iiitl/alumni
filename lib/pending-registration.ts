import { randomUUID } from "crypto";
import { redis as redisClient } from "@/lib/redis";
import { isIiitlEmail, isSignupToken, normalizeEmail } from "@/lib/auth-utils";

/**
 * Someone who filled in the registration form and hasn't confirmed their email
 * yet. It waits in Redis, behind the one-time token in their verification
 * link, until they open the link and enter their password on /verify-email.
 */
export type PendingRegistration = {
  email: string;
  name: string;
  branch: string;
  graduationYear: number;
  hashedPassword: string;
};

const LIFETIME_SECONDS = 24 * 60 * 60;

const keyFor = (token: string) => `verify_${token}`;

function redis() {
  if (!redisClient) {
    throw new Error("Server configuration error: Redis is required for registration.");
  }
  return redisClient;
}

/** Null unless the stored data is a complete registration for an IIITL address. */
function parse(raw: unknown): PendingRegistration | null {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== "object") return null;

  const { email, name, branch, graduationYear, hashedPassword } = data as Record<string, unknown>;
  const normalized = normalizeEmail(email);
  if (
    !isIiitlEmail(normalized) ||
    typeof name !== "string" ||
    typeof branch !== "string" ||
    typeof graduationYear !== "number" ||
    typeof hashedPassword !== "string"
  ) {
    return null;
  }
  return { email: normalized, name, branch, graduationYear, hashedPassword };
}

/** Stores the registration for 24 hours and returns the token for its verification link. */
export async function savePendingRegistration(pending: PendingRegistration): Promise<string> {
  const token = randomUUID();
  await redis().set(keyFor(token), JSON.stringify(pending), { ex: LIFETIME_SECONDS });
  return token;
}

/** Looks a pending registration up without using its token up. */
export async function readPendingRegistration(token: string): Promise<PendingRegistration | null> {
  if (!isSignupToken(token)) return null;
  return parse(await redis().get(keyFor(token)));
}

/**
 * Takes the pending registration for a token, once. GETDEL makes the token
 * single-use even when two requests arrive at the same moment: the second
 * gets null.
 */
export async function claimPendingRegistration(token: string): Promise<PendingRegistration | null> {
  if (!isSignupToken(token)) return null;
  return parse(await redis().getdel(keyFor(token)));
}

/** Drops a pending registration, e.g. when its verification email couldn't be sent. */
export async function discardPendingRegistration(token: string): Promise<void> {
  await redis().del(keyFor(token));
}
