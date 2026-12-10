import { after, NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createHash, randomUUID } from "crypto";
import { connectDB } from "@/lib/db";
import { getAdmin, getOwner } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { isIiitlEmail, normalizeEmail, passwordProblem } from "@/lib/auth-utils";
import { inferIdentityFromEmailOrRoll, type MemberRole } from "@/lib/iiitl-identity";
import { sendEmail } from "@/lib/email";
import { fetchAdminUserRows } from "@/lib/admin-users";
import { resolveEffectiveRole } from "@/lib/rbac";
import { logAudit } from "@/utils/auditLogger";
import AppToken from "@/models/AppToken";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const roleFilter = searchParams.get("role");
  const memberRoleFilter = searchParams.get("memberRole");
  const verificationFilter = searchParams.get("verificationStatus");
  const q = searchParams.get("q")?.trim();

  const query: Record<string, unknown> = {};
  if (roleFilter === "admin" || roleFilter === "user" || roleFilter === "owner") {
    query.role = roleFilter;
  }
  if (
    memberRoleFilter === "student" ||
    memberRoleFilter === "alumni" ||
    memberRoleFilter === "faculty"
  ) {
    query.memberRole = memberRoleFilter;
  }
  if (
    verificationFilter === "unverified" ||
    verificationFilter === "pending" ||
    verificationFilter === "verified" ||
    verificationFilter === "rejected"
  ) {
    query.verificationStatus = verificationFilter;
  }
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [{ name: regex }, { email: regex }, { rollNumber: regex }];
  }

  const formatted = await fetchAdminUserRows(query);

  return NextResponse.json({ users: formatted });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const owner = await getOwner();
    if (!owner) {
      return NextResponse.json(
        { error: "Only the site owner can create admins." },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const email = normalizeEmail(body.email);
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
    const rawPassword = typeof body.password === "string" ? body.password : "";
    const rawMemberRole = body.memberRole;
    const memberRole: MemberRole =
      rawMemberRole === "student" || rawMemberRole === "alumni" || rawMemberRole === "faculty"
        ? rawMemberRole
        : "faculty";

    if (!isIiitlEmail(email)) {
      return NextResponse.json(
        { error: "Admin email must be an @iiitl.ac.in address." },
        { status: 400 }
      );
    }

    if (resolveEffectiveRole(email) === "owner") {
      return NextResponse.json(
        { error: "The site owner configured in .env already holds owner privileges." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      const previousRole = resolveEffectiveRole(existing.email, existing.role);
      existing.role = "admin";
      if (name && !existing.name) existing.name = name;
      if (!existing.memberRole) existing.memberRole = memberRole;
      if (existing.verificationStatus !== "verified") {
        existing.verificationStatus = "verified";
        existing.verificationMethod = "admin_manual";
      }
      existing.onboardingCompleted = true;
      await existing.save();

      await logAudit({
        req,
        actorId: owner.id,
        actorEmail: owner.email,
        actorRole: owner.role,
        action: "PROMOTE_ADMIN",
        targetType: "User",
        targetId: existing._id.toString(),
        diff: { email, oldRole: previousRole, newRole: "admin" },
      });

      return NextResponse.json({
        success: true,
        user: {
          id: existing._id.toString(),
          email: existing.email,
          name: existing.name ?? "",
          role: "admin",
          memberRole: existing.memberRole ?? null,
        },
      });
    }

    if (!name) {
      return NextResponse.json(
        { error: "Name is required when creating a new admin account." },
        { status: 400 }
      );
    }

    const passwordToHash = rawPassword || `${randomUUID()}-Aa1!`;
    if (rawPassword) {
      const problem = passwordProblem(rawPassword);
      if (problem) {
        return NextResponse.json({ error: problem }, { status: 400 });
      }
    }

    const hashedPassword = await bcrypt.hash(passwordToHash, 10);
    const inferred = inferIdentityFromEmailOrRoll({ email });

    const created = await User.create({
      email,
      name,
      hashedPassword,
      role: "admin",
      memberRole: inferred.verified ? inferred.memberRole ?? memberRole : memberRole,
      rollNumber: inferred.rollNumber ?? undefined,
      joiningYear: inferred.joiningYear ?? undefined,
      graduationYear: inferred.graduationYear ?? undefined,
      branch: inferred.branch ?? undefined,
      degree: inferred.degree ?? undefined,
      verificationStatus: "verified",
      verificationMethod: inferred.verified ? inferred.verificationMethod : "admin_manual",
      onboardingCompleted: true,
      emailVerified: new Date(),
    });

    let setupEmailQueued = false;
    if (!rawPassword) {
      const rawToken = randomUUID();
      const tokenHash = createHash("sha256").update(rawToken).digest("hex");
      await AppToken.create({
        tokenHash,
        purpose: "password_reset",
        userId: created._id,
        email,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const baseUrl = process.env.AUTH_URL || req.nextUrl.origin;
      const setupUrl = new URL("/reset-password", baseUrl);
      setupUrl.searchParams.set("token", rawToken);
      setupEmailQueued = true;

      after(async () => {
        await sendEmail({
          to: email,
          subject: "Your IIITL Alumni Portal administrator access",
          text: `You have been granted administrator access on the IIITL Alumni Portal.\n\nSet your password within 24 hours to sign in: ${setupUrl}`,
          html: `<p>You have been granted administrator access on the IIITL Alumni Portal.</p><p><a href="${setupUrl}">Set your password within 24 hours to sign in</a></p>`,
        });
      });
    }

    await logAudit({
      req,
      actorId: owner.id,
      actorEmail: owner.email,
      actorRole: owner.role,
      action: "CREATE_ADMIN",
      targetType: "User",
      targetId: created._id.toString(),
      diff: { email, role: "admin", memberRole: created.memberRole, setupEmailQueued },
    });

    return NextResponse.json(
      {
        success: true,
        setupEmailQueued,
        user: {
          id: created._id.toString(),
          email: created.email,
          name: created.name ?? "",
          role: "admin",
          memberRole: created.memberRole ?? null,
        },
      },
      { status: 201 }
    );
  },
  { key: "admin:users:create", maxRequests: 20, window: "1 m" }
);
