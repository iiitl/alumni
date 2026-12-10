/** The only email domain allowed to sign up or sign in. */
export const IIITL_EMAIL_DOMAIN = "iiitl.ac.in";

/** The longest address the mail standards allow (RFC 5321). */
const MAX_EMAIL_LENGTH = 254;

/**
 * Normalizes an email address for storage and lookup.
 *
 * Emails are compared case-insensitively everywhere in the auth flows, so every
 * read and write goes through this helper. It mirrors Auth.js's default
 * normalizer (NFKC, lowercase, trim), so the users Auth.js stores line up with ours.
 *
 * @param value - A raw form value or string.
 * @returns The normalized email, or `null` when the value is not a non-empty string.
 */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.normalize("NFKC").trim().toLowerCase();
  return email.length > 0 ? email : null;
}

/**
 * Checks that an (already normalized) email belongs to the IIITL domain.
 *
 * @param email - A normalized email address.
 * @returns `true` when the address is a single `@iiitl.ac.in` mailbox of a valid length.
 */
export function isIiitlEmail(email: string | null | undefined): email is string {
  if (!email || email.length > MAX_EMAIL_LENGTH) return false;
  const parts = email.split("@");
  return parts.length === 2 && parts[0].length > 0 && parts[1] === IIITL_EMAIL_DOMAIN;
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * bcrypt only reads the first 72 bytes of a password, so a longer one would be
 * cut short without the person knowing.
 */
export const MAX_PASSWORD_BYTES = 72;

/**
 * Checks a password someone is choosing for their account.
 *
 * @returns A message to show them, or `null` when the password is fine.
 */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return `Password is too long. Use ${MAX_PASSWORD_BYTES} characters or fewer (letters outside the English alphabet count as two or more).`;
  }
  return null;
}

/** The shape of the one-time tokens in sign-up links (`crypto.randomUUID()`). */
const SIGNUP_TOKEN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/**
 * Checks whether an account is permitted to hold an active session:
 * either a primary `@iiitl.ac.in` address, or a verified alumnus linked
 * via an admin-issued directory invitation (`alumnusId` + `verified`).
 */
export function isAllowedMemberAccount(
  primaryEmail: unknown,
  alumnusId: unknown,
  verificationStatus: unknown
): boolean {
  const normalized = normalizeEmail(primaryEmail);
  return (
    isIiitlEmail(normalized) ||
    Boolean(alumnusId && verificationStatus === "verified")
  );
}

/** Narrows an untrusted value to a sign-up token, before it is used in a lookup. */
export function isSignupToken(value: unknown): value is string {
  return typeof value === "string" && SIGNUP_TOKEN.test(value);
}
