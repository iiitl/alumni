import { randomUUID } from "crypto";
import { getMongoClient } from "@/lib/mongodb";
import { redis as redisClient } from "@/lib/redis";
import { isIiitlEmail, isSignupToken, normalizeEmail } from "@/lib/auth-utils";
import { isOwnerEmail } from "@/lib/roles";
import type { MemberRole, VerificationMethod } from "@/lib/iiitl-identity";

/**
 * Someone who filled in the registration form and hasn't confirmed their email
 * yet. It waits in Redis, behind the one-time token in their verification
 * link, until they open the link and enter their password on /verify-email.
 */
export type PendingRegistration = {
  email: string;
  name: string;
  branch: string | null;
  degree: string | null;
  graduationYear: number | null;
  joiningYear: number | null;
  rollNumber: string | null;
  memberRole: MemberRole;
  department: string | null;
  designation: string | null;
  verificationStatus: "verified" | "pending" | "unverified";
  verificationMethod: VerificationMethod;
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

  const record = data as Record<string, unknown>;
  const normalized = normalizeEmail(record.email);
  if (
    !isIiitlEmail(normalized) ||
    typeof record.name !== "string" ||
    typeof record.hashedPassword !== "string"
  ) {
    return null;
  }

  const memberRole: MemberRole =
    record.memberRole === "student" ||
    record.memberRole === "alumni" ||
    record.memberRole === "faculty"
      ? record.memberRole
      : "alumni";

  const verificationStatus =
    record.verificationStatus === "verified" ||
    record.verificationStatus === "pending" ||
    record.verificationStatus === "unverified"
      ? record.verificationStatus
      : "unverified";

  const verificationMethod: VerificationMethod =
    record.verificationMethod === "email_roll" ||
    record.verificationMethod === "roll_number" ||
    record.verificationMethod === "admin_manual" ||
    record.verificationMethod === "none"
      ? record.verificationMethod
      : "none";

  return {
    email: normalized,
    name: record.name,
    branch: typeof record.branch === "string" ? record.branch : null,
    degree: typeof record.degree === "string" ? record.degree : null,
    graduationYear: typeof record.graduationYear === "number" ? record.graduationYear : null,
    joiningYear: typeof record.joiningYear === "number" ? record.joiningYear : null,
    rollNumber: typeof record.rollNumber === "string" ? record.rollNumber : null,
    memberRole,
    department: typeof record.department === "string" ? record.department : null,
    designation: typeof record.designation === "string" ? record.designation : null,
    verificationStatus,
    verificationMethod,
    hashedPassword: record.hashedPassword,
  };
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
  if (!isSignupToken(token)) return;
  await redis().del(keyFor(token));
}

/**
 * Inserts a verified member record into `users` from a confirmed
 * registration payload. Returns `true` if a new document was inserted.
 */
export async function insertRegisteredUser(pending: PendingRegistration): Promise<boolean> {
  const db = (await getMongoClient()).db();
  const now = new Date();
  const userDoc: Record<string, unknown> = {
    email: pending.email,
    name: pending.name,
    hashedPassword: pending.hashedPassword,
    role: isOwnerEmail(pending.email) ? "owner" : "user",
    memberRole: pending.memberRole,
    branch: pending.branch,
    degree: pending.degree,
    graduationYear: pending.graduationYear,
    joiningYear: pending.joiningYear,
    department: pending.department,
    designation: pending.designation,
    verificationStatus: pending.verificationStatus,
    verificationMethod: pending.verificationMethod,
    onboardingCompleted: true,
    emailVerified: now,
    createdAt: now,
    updatedAt: now,
  };
  if (pending.rollNumber) {
    userDoc.rollNumber = pending.rollNumber;
  }

  const result = await db.collection("users").updateOne(
    { email: pending.email },
    { $setOnInsert: userDoc },
    { upsert: true }
  );
  return result.upsertedCount > 0;
}
