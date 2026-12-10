import type { Branch } from "@/lib/branches";
import { isIiitlEmail, normalizeEmail } from "@/lib/auth-utils";

export type MemberRole = "student" | "alumni" | "faculty";

export type VerificationMethod = "email_roll" | "roll_number" | "admin_manual" | "none";

export type ParsedRollInfo = {
  rollNumber: string;
  prefix: string;
  joiningYear: number;
  graduationYear: number;
  branch: Branch | null;
  degree: "B.Tech" | "M.Tech" | "MBA" | "M.Sc.";
  inferredMemberRole: "student" | "alumni";
};

export type InferredIdentity = {
  verified: boolean;
  verificationMethod: VerificationMethod;
  rollNumber: string | null;
  joiningYear: number | null;
  graduationYear: number | null;
  branch: Branch | null;
  degree: string | null;
  memberRole: MemberRole | null;
};

type PrefixSpec = {
  branch: Branch | null;
  degree: ParsedRollInfo["degree"];
  durationYears: number;
};

/**
 * Known IIIT Lucknow roll-number prefixes:
 * - LCS -> B.Tech CSE (4 years)
 * - LIT -> B.Tech IT (4 years)
 * - LCI -> B.Tech CSAI (4 years)
 * - LCB -> B.Tech CSB (4 years)
 * - LEC -> B.Tech ECE (4 years)
 * - MDB -> MBA Digital Business (2 years)
 * - MSC -> M.Sc. (2 years)
 * - MTC -> M.Tech (2 years)
 */
const ROLL_PREFIXES: Record<string, PrefixSpec> = {
  LCS: { branch: "CSE", degree: "B.Tech", durationYears: 4 },
  LIT: { branch: "IT", degree: "B.Tech", durationYears: 4 },
  LCI: { branch: "CSAI", degree: "B.Tech", durationYears: 4 },
  LCB: { branch: "CSB", degree: "B.Tech", durationYears: 4 },
  LEC: { branch: "ECE", degree: "B.Tech", durationYears: 4 },
  MDB: { branch: null, degree: "MBA", durationYears: 2 },
  MSC: { branch: null, degree: "M.Sc.", durationYears: 2 },
  MTC: { branch: null, degree: "M.Tech", durationYears: 2 },
};

const ROLL_PATTERN = /^([a-z]{3})(20\d{2})(\d{2,4})$/i;

/** IIIT Lucknow admitted its inaugural batch in 2015. */
const FIRST_JOINING_YEAR = 2015;

/**
 * Determines whether a cohort graduating in `graduationYear` has graduated by `now`.
 * IIITL's academic year concludes around late May, so from June 1 onward of
 * `graduationYear`, that cohort is classified as `"alumni"`.
 */
export function inferCohortRole(graduationYear: number, now = new Date()): "student" | "alumni" {
  const cutoff = Date.UTC(graduationYear, 5, 1); // June 1 UTC of graduation year
  return now.getTime() >= cutoff ? "alumni" : "student";
}

/**
 * Parses an IIITL roll number or email local-part (e.g. `lci2023012`, `LCS2019001`).
 * Returns `null` when the string does not match a known IIITL roll pattern or
 * has an out-of-range joining year.
 */
export function parseIiitlRoll(raw: unknown, now = new Date()): ParsedRollInfo | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = ROLL_PATTERN.exec(trimmed);
  if (!match) return null;

  const prefix = match[1].toUpperCase();
  const spec = ROLL_PREFIXES[prefix];
  if (!spec) return null;

  const joiningYear = Number(match[2]);
  const maxJoiningYear = now.getUTCFullYear() + 1;
  if (joiningYear < FIRST_JOINING_YEAR || joiningYear > maxJoiningYear) {
    return null;
  }

  const graduationYear = joiningYear + spec.durationYears;
  return {
    rollNumber: `${prefix}${match[2]}${match[3]}`,
    prefix,
    joiningYear,
    graduationYear,
    branch: spec.branch,
    degree: spec.degree,
    inferredMemberRole: inferCohortRole(graduationYear, now),
  };
}

/**
 * Extracts student/alumni identity from either an `@iiitl.ac.in` sign-in email
 * (`lci2023012@iiitl.ac.in`) or an explicitly provided roll number (`LCI2023012`).
 *
 * Email-embedded roll numbers take precedence when valid because the user proved
 * ownership of that exact mailbox.
 */
export function inferIdentityFromEmailOrRoll(params: {
  email?: unknown;
  rollNumber?: unknown;
  now?: Date;
}): InferredIdentity {
  const now = params.now ?? new Date();
  const normalizedEmail = normalizeEmail(params.email);

  if (isIiitlEmail(normalizedEmail)) {
    const localPart = normalizedEmail.split("@")[0];
    const fromEmail = parseIiitlRoll(localPart, now);
    if (fromEmail) {
      return {
        verified: true,
        verificationMethod: "email_roll",
        rollNumber: fromEmail.rollNumber,
        joiningYear: fromEmail.joiningYear,
        graduationYear: fromEmail.graduationYear,
        branch: fromEmail.branch,
        degree: fromEmail.degree,
        memberRole: fromEmail.inferredMemberRole,
      };
    }
  }

  const fromRoll = parseIiitlRoll(params.rollNumber, now);
  if (fromRoll) {
    return {
      verified: true,
      verificationMethod: "roll_number",
      rollNumber: fromRoll.rollNumber,
      joiningYear: fromRoll.joiningYear,
      graduationYear: fromRoll.graduationYear,
      branch: fromRoll.branch,
      degree: fromRoll.degree,
      memberRole: fromRoll.inferredMemberRole,
    };
  }

  return {
    verified: false,
    verificationMethod: "none",
    rollNumber: null,
    joiningYear: null,
    graduationYear: null,
    branch: null,
    degree: null,
    memberRole: null,
  };
}

export function formatMemberRoleLabel(role: MemberRole | null | undefined): string {
  switch (role) {
    case "student":
      return "Current Student";
    case "alumni":
      return "Alumni";
    case "faculty":
      return "Faculty";
    default:
      return "Member";
  }
}

/**
 * Determines the initial member verification state after email verification or
 * onboarding. Students and faculty must be verified explicitly by an admin,
 * whereas alumni signing in with an authentic graduated `@iiitl.ac.in` roll
 * email (and the configured `.env` owner) start verified.
 */
export function resolveInitialVerificationStatus(
  memberRole: MemberRole | null | undefined,
  verificationMethod: VerificationMethod,
  isOwner = false
): "verified" | "unverified" {
  if (isOwner) return "verified";
  if (memberRole === "alumni" && verificationMethod === "email_roll") return "verified";
  return "unverified";
}
