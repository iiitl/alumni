import { Types } from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { isAllowedMemberAccount, normalizeEmail } from "@/lib/auth-utils";
import User, { type IUser, type UserVerificationStatus } from "@/models/User";
import {
  getOwnerEmail,
  isOwnerEmail,
  resolveEffectiveRole,
  type MemberRole,
  type SystemRole,
} from "@/lib/roles";

export { getOwnerEmail, isOwnerEmail, resolveEffectiveRole };
export type { SystemRole, MemberRole };

export type SessionUserRecord = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: SystemRole;
  memberRole: MemberRole | null;
  rollNumber: string | null;
  joiningYear: number | null;
  graduationYear: number | null;
  branch: string | null;
  degree: string | null;
  department: string | null;
  designation: string | null;
  company: string | null;
  city: string | null;
  headline: string | null;
  bio: string | null;
  linkedinUrl: string | null;
  skills: string[];
  verificationStatus: UserVerificationStatus;
  verificationMethod: string;
  alumnusId: string | null;
  pendingClaimAlumnusId: string | null;
  verificationNote: string | null;
  verificationRequestedAt: string | null;
  onboardingCompleted: boolean;
  privacy: {
    showEmailToMembers: boolean;
    showRollNumber: boolean;
    showLinkedIn: boolean;
    showCompany: boolean;
    showCity: boolean;
    openToMentorship: boolean;
  };
};

function toSessionUserRecord(doc: IUser): SessionUserRecord {
  const email = normalizeEmail(doc.email) ?? doc.email;
  return {
    id: doc._id.toString(),
    email,
    name: doc.name ?? null,
    image: doc.image ?? null,
    role: resolveEffectiveRole(email, doc.role),
    memberRole: doc.memberRole ?? null,
    rollNumber: doc.rollNumber ?? null,
    joiningYear: typeof doc.joiningYear === "number" ? doc.joiningYear : null,
    graduationYear: typeof doc.graduationYear === "number" ? doc.graduationYear : null,
    branch: doc.branch ?? null,
    degree: doc.degree ?? null,
    department: doc.department ?? null,
    designation: doc.designation ?? null,
    company: doc.company ?? null,
    city: doc.city ?? null,
    headline: doc.headline ?? null,
    bio: doc.bio ?? null,
    linkedinUrl: doc.linkedinUrl ?? null,
    skills: doc.skills ?? [],
    verificationStatus: doc.verificationStatus ?? "unverified",
    verificationMethod: doc.verificationMethod ?? "none",
    alumnusId: doc.alumnusId ? doc.alumnusId.toString() : null,
    pendingClaimAlumnusId: doc.pendingClaimAlumnusId ? doc.pendingClaimAlumnusId.toString() : null,
    verificationNote: doc.verificationNote ?? null,
    verificationRequestedAt: doc.verificationRequestedAt
      ? doc.verificationRequestedAt.toISOString()
      : null,
    onboardingCompleted: Boolean(doc.onboardingCompleted),
    privacy: {
      showEmailToMembers: Boolean(doc.privacy?.showEmailToMembers),
      showRollNumber: Boolean(doc.privacy?.showRollNumber),
      showLinkedIn: doc.privacy?.showLinkedIn ?? true,
      showCompany: doc.privacy?.showCompany ?? true,
      showCity: doc.privacy?.showCity ?? true,
      openToMentorship: Boolean(doc.privacy?.openToMentorship),
    },
  };
}

/**
 * Fetches the live signed-in user from MongoDB by session user ID.
 * Allows both `@iiitl.ac.in` members and verified alumni linked via admin invite.
 * Returns `null` when unauthenticated or when the account no longer exists.
 */
export async function getCurrentUser(): Promise<SessionUserRecord | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (typeof id !== "string" || !Types.ObjectId.isValid(id)) return null;

  await connectDB();
  const user = await User.findById(id).lean<IUser | null>();
  if (!user) return null;

  if (!isAllowedMemberAccount(user.email, user.alumnusId, user.verificationStatus)) {
    return null;
  }

  return toSessionUserRecord(user);
}

/**
 * Requires an authenticated user; returns the user or `null`.
 */
export async function requireAuth(): Promise<SessionUserRecord | null> {
  return getCurrentUser();
}

/**
 * Requires a signed-in user whose effective system role is in `allowedRoles`.
 */
export async function requireRole(
  allowedRoles: readonly SystemRole[]
): Promise<SessionUserRecord | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return allowedRoles.includes(user.role) ? user : null;
}

/**
 * Requires a signed-in user whose persona role (`student`, `alumni`, `faculty`)
 * is in `allowedMemberRoles`.
 */
export async function requireMemberRole(
  allowedMemberRoles: readonly MemberRole[]
): Promise<SessionUserRecord | null> {
  const user = await getCurrentUser();
  if (!user || !user.memberRole) return null;
  return allowedMemberRoles.includes(user.memberRole) ? user : null;
}
