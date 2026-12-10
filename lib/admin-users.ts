import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { resolveEffectiveRole, type MemberRole, type SystemRole } from "@/lib/roles";
import Alumnus from "@/models/Alumnus";
import User, { type UserVerificationStatus } from "@/models/User";

export type AdminUserPendingClaim = {
  id: string;
  name: string;
  batch: number | null;
  branch: string | null;
  linkedinUrl: string | null;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: SystemRole;
  memberRole: MemberRole | null;
  rollNumber: string | null;
  branch: string | null;
  graduationYear: number | null;
  joiningYear?: number | null;
  department: string | null;
  designation: string | null;
  verificationStatus: UserVerificationStatus;
  verificationMethod: string;
  verificationNote?: string | null;
  pendingClaim?: AdminUserPendingClaim | null;
  onboardingCompleted?: boolean;
  createdAt: string | null;
};

/**
 * Queries member rows for admin governance UI/API and enriches any pending
 * directory claims via a batched Alumnus lookup (avoids Mongoose `StrictPopulateError`
 * across hot-reloaded dev modules).
 */
export async function fetchAdminUserRows(
  query: Record<string, unknown> = {}
): Promise<AdminUserRow[]> {
  await connectDB();

  const users = await User.find(query)
    .select(
      "name email role memberRole rollNumber branch graduationYear joiningYear department designation verificationStatus verificationMethod verificationNote pendingClaimAlumnusId onboardingCompleted createdAt"
    )
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const claimIds = [
    ...new Set(
      users
        .map((u) => u.pendingClaimAlumnusId?.toString())
        .filter((id): id is string => Boolean(id && Types.ObjectId.isValid(id)))
    ),
  ];

  const claimMap = new Map<string, AdminUserPendingClaim>();
  if (claimIds.length > 0) {
    const claims = await Alumnus.find({ _id: { $in: claimIds } })
      .select("name batch branch linkedinUrl")
      .lean();
    for (const c of claims) {
      claimMap.set(c._id.toString(), {
        id: c._id.toString(),
        name: c.name ?? "Directory Record",
        batch: typeof c.batch === "number" ? c.batch : null,
        branch: c.branch ?? null,
        linkedinUrl: c.linkedinUrl ?? null,
      });
    }
  }

  return users.map((u) => {
    const pendingId = u.pendingClaimAlumnusId?.toString();
    return {
      id: u._id.toString(),
      name: u.name ?? "",
      email: u.email,
      role: resolveEffectiveRole(u.email, u.role),
      memberRole: u.memberRole ?? null,
      rollNumber: u.rollNumber ?? null,
      branch: u.branch ?? null,
      graduationYear: u.graduationYear ?? null,
      joiningYear: u.joiningYear ?? null,
      department: u.department ?? null,
      designation: u.designation ?? null,
      verificationStatus: u.verificationStatus ?? "unverified",
      verificationMethod: u.verificationMethod ?? "none",
      verificationNote: u.verificationNote ?? null,
      pendingClaim: pendingId ? (claimMap.get(pendingId) ?? null) : null,
      onboardingCompleted: Boolean(u.onboardingCompleted),
      createdAt: u.createdAt?.toISOString() ?? null,
    };
  });
}
