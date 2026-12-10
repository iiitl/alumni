import { isIiitlEmail, normalizeEmail } from "@/lib/auth-utils";
import type { MemberRole } from "@/lib/iiitl-identity";

export type SystemRole = "user" | "admin" | "owner";
export type { MemberRole };

/**
 * Returns the single owner email configured via `OWNER_EMAIL` in `.env`,
 * or `null` when unset/invalid.
 */
export function getOwnerEmail(): string | null {
  const email = normalizeEmail(process.env.OWNER_EMAIL);
  return isIiitlEmail(email) ? email : null;
}

/** True when `email` matches the single configured `OWNER_EMAIL`. */
export function isOwnerEmail(email: unknown): boolean {
  const owner = getOwnerEmail();
  const normalized = normalizeEmail(email);
  return Boolean(owner && normalized && owner === normalized);
}

/**
 * Resolves the authoritative system privilege role for a user.
 * Only the single `OWNER_EMAIL` in `.env` ever holds `"owner"`.
 */
export function resolveEffectiveRole(email: string, storedRole?: string | null): SystemRole {
  if (isOwnerEmail(email)) return "owner";
  if (storedRole === "admin") return "admin";
  return "user";
}
