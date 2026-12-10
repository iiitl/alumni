import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin, getOwner } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { isOwnerEmail, resolveEffectiveRole } from "@/lib/rbac";
import { parseIiitlRoll } from "@/lib/iiitl-identity";
import { deleteUserAndCleanup } from "@/lib/user-cleanup";
import { logAudit } from "@/utils/auditLogger";
import Alumnus from "@/models/Alumnus";
import User from "@/models/User";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    await connectDB();
    const target = await User.findById(id);
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existingTargetRole = resolveEffectiveRole(target.email, target.role);
    if ((existingTargetRole === "owner" || existingTargetRole === "admin") && admin.role !== "owner") {
      return NextResponse.json(
        { error: "Only the site owner can modify administrator or owner accounts." },
        { status: 403 }
      );
    }

    const diff: Record<string, unknown> = {};

    // Role changes (user <-> admin) are restricted strictly to the .env Owner.
    if (body.role !== undefined) {
      const owner = await getOwner();
      if (!owner) {
        return NextResponse.json(
          { error: "Only the site owner can grant or revoke admin privileges." },
          { status: 403 }
        );
      }
      if (isOwnerEmail(target.email)) {
        return NextResponse.json(
          { error: "The site owner's privileges are managed via .env." },
          { status: 400 }
        );
      }
      if (body.role !== "admin" && body.role !== "user") {
        return NextResponse.json(
          { error: "Role can only be set to 'admin' or 'user'." },
          { status: 400 }
        );
      }
      const oldRole = resolveEffectiveRole(target.email, target.role);
      target.role = body.role;
      diff.role = { from: oldRole, to: body.role };
    }

    if (
      body.memberRole === "student" ||
      body.memberRole === "alumni" ||
      body.memberRole === "faculty"
    ) {
      diff.memberRole = { from: target.memberRole ?? null, to: body.memberRole };
      target.memberRole = body.memberRole;
    }

    if (
      body.verificationStatus === "verified" ||
      body.verificationStatus === "pending" ||
      body.verificationStatus === "rejected" ||
      body.verificationStatus === "unverified"
    ) {
      if (target.verificationStatus !== body.verificationStatus) {
        diff.verificationStatus = {
          from: target.verificationStatus,
          to: body.verificationStatus,
        };
      }
      target.verificationStatus = body.verificationStatus;
      if (body.verificationStatus === "verified" && target.verificationMethod === "none") {
        target.verificationMethod = "admin_manual";
      }

      if (body.verificationStatus === "verified" && target.pendingClaimAlumnusId) {
        const claimed = await Alumnus.findOneAndUpdate(
          {
            _id: target.pendingClaimAlumnusId,
            verificationStatus: { $in: ["pending", "approved"] },
          },
          { $set: { verificationStatus: "claimed" } },
          { new: true }
        ).lean();

        if (!claimed) {
          return NextResponse.json(
            { error: "Requested directory record is already claimed or unavailable." },
            { status: 409 }
          );
        }

        target.alumnusId = claimed._id;
        if (claimed.company && !target.company) target.company = claimed.company;
        if (claimed.city && !target.city) target.city = claimed.city;
        if (claimed.headline && !target.headline) target.headline = claimed.headline;
        if (claimed.linkedinUrl && !target.linkedinUrl) target.linkedinUrl = claimed.linkedinUrl;
        target.pendingClaimAlumnusId = null;
        diff.claimedAlumnusId = claimed._id.toString();
      } else if (body.verificationStatus === "rejected" && target.pendingClaimAlumnusId) {
        diff.rejectedClaimAlumnusId = target.pendingClaimAlumnusId.toString();
        target.pendingClaimAlumnusId = null;
      }
    }

    if (body.rejectClaim === true && target.pendingClaimAlumnusId) {
      diff.rejectedClaimAlumnusId = target.pendingClaimAlumnusId.toString();
      target.pendingClaimAlumnusId = null;
      if (target.verificationStatus === "pending") {
        diff.verificationStatus = { from: target.verificationStatus, to: "unverified" };
        target.verificationStatus = "unverified";
      }
    }

    if (typeof body.rollNumber === "string" && body.rollNumber.trim()) {
      const parsed = parseIiitlRoll(body.rollNumber.trim());
      if (!parsed) {
        return NextResponse.json({ error: "Invalid IIITL roll number format." }, { status: 400 });
      }
      const conflict = await User.findOne({
        rollNumber: parsed.rollNumber,
        _id: { $ne: target._id },
      })
        .select("_id")
        .lean();
      if (conflict) {
        return NextResponse.json(
          { error: "Roll number is already assigned to another user." },
          { status: 409 }
        );
      }
      diff.rollNumber = { from: target.rollNumber ?? null, to: parsed.rollNumber };
      target.rollNumber = parsed.rollNumber;
      target.joiningYear = parsed.joiningYear;
      target.graduationYear = parsed.graduationYear;
      if (parsed.branch) target.branch = parsed.branch;
      target.degree = parsed.degree;
      target.memberRole = parsed.inferredMemberRole;
      target.verificationStatus = "verified";
      target.verificationMethod = "admin_manual";
    }

    if (Object.keys(diff).length === 0) {
      return NextResponse.json({ error: "No valid changes provided." }, { status: 400 });
    }

    target.onboardingCompleted = true;
    await target.save();

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: diff.role
        ? "UPDATE_USER_ROLE"
        : diff.claimedAlumnusId
          ? "APPROVE_CLAIM_AND_VERIFY"
          : "UPDATE_USER_VERIFICATION",
      targetType: "User",
      targetId: target._id.toString(),
      diff,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: target._id.toString(),
        email: target.email,
        name: target.name ?? "",
        role: resolveEffectiveRole(target.email, target.role),
        memberRole: target.memberRole ?? null,
        verificationStatus: target.verificationStatus,
        ...(target.pendingClaimAlumnusId ? {} : { pendingClaim: null }),
      },
    });
  },
  { key: "admin:users:patch", maxRequests: 30, window: "1 m" }
);

export const DELETE = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const owner = await getOwner();
    if (!owner) {
      return NextResponse.json(
        { error: "Only the site owner can delete admins." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectDB();
    const target = await User.findById(id);
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (isOwnerEmail(target.email)) {
      return NextResponse.json(
        { error: "Cannot delete the site owner configured in .env." },
        { status: 400 }
      );
    }

    const targetEmail = target.email;
    const targetRole = resolveEffectiveRole(target.email, target.role);

    await deleteUserAndCleanup(target._id, target.alumnusId);

    await logAudit({
      req,
      actorId: owner.id,
      actorEmail: owner.email,
      actorRole: owner.role,
      action: targetRole === "admin" ? "DELETE_ADMIN" : "DELETE_USER",
      targetType: "User",
      targetId: id,
      diff: { email: targetEmail, deletedRole: targetRole },
    });

    return NextResponse.json({ success: true });
  },
  { key: "admin:users:delete", maxRequests: 20, window: "1 m" }
);
