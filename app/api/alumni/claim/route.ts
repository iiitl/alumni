import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { parseIiitlRoll } from "@/lib/iiitl-identity";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import Alumnus from "@/models/Alumnus";
import User from "@/models/User";

const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/g;

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  await connectDB();

  const filter: Record<string, unknown> = {
    verificationStatus: { $in: ["pending", "approved"] },
  };
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { company: regex }, { branch: regex }];
  }

  const matches = await Alumnus.find(filter)
    .select("name batch branch degree company role city linkedinUrl verificationStatus")
    .sort({ batch: -1, name: 1 })
    .limit(25)
    .lean();

  return NextResponse.json({
    records: matches.map((m) => ({
      id: m._id.toString(),
      name: m.name,
      batch: m.batch ?? null,
      branch: m.branch ?? null,
      degree: m.degree ?? null,
      company: m.company ?? null,
      role: m.role ?? null,
      city: m.city ?? null,
      linkedinUrl: m.linkedinUrl ?? null,
      verificationStatus: m.verificationStatus,
    })),
  });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.memberRole === "faculty") {
      return NextResponse.json(
        { error: "Faculty members should request verification from their faculty dashboard." },
        { status: 403 }
      );
    }

    if (user.alumnusId) {
      return NextResponse.json(
        { error: "Your account is already linked to a claimed directory profile." },
        { status: 409 }
      );
    }

    let body: { alumnusId?: unknown; rollNumber?: unknown; note?: unknown };
    try {
      body = (await req.json()) as { alumnusId?: unknown; rollNumber?: unknown; note?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const alumnusId = typeof body.alumnusId === "string" ? body.alumnusId : "";
    if (!Types.ObjectId.isValid(alumnusId)) {
      return NextResponse.json({ error: "Invalid alumnusId." }, { status: 400 });
    }

    const rawRoll =
      typeof body.rollNumber === "string"
        ? body.rollNumber.replace(CONTROL_CHARS, "").trim()
        : "";
    const note =
      typeof body.note === "string"
        ? body.note.replace(CONTROL_CHARS, " ").trim().slice(0, 500)
        : "";

    await connectDB();

    const candidate = await Alumnus.findOne({
      _id: alumnusId,
      verificationStatus: { $in: ["pending", "approved"] },
    })
      .select("name linkedinUrl")
      .lean();

    if (!candidate) {
      return NextResponse.json(
        { error: "Record not available to claim (it may already be claimed or rejected)." },
        { status: 409 }
      );
    }

    const updateSet: Record<string, unknown> = {
      pendingClaimAlumnusId: candidate._id,
      verificationRequestedAt: new Date(),
      onboardingCompleted: true,
      verificationStatus: user.verificationStatus === "verified" ? "verified" : "pending",
    };
    if (note) {
      updateSet.verificationNote = note;
    }

    if (rawRoll) {
      const parsed = parseIiitlRoll(rawRoll);
      if (!parsed) {
        return NextResponse.json(
          { error: "Roll number must match IIITL format (e.g. LCI2023012, LCS2020001)." },
          { status: 400 }
        );
      }
      const conflict = await User.findOne({
        rollNumber: parsed.rollNumber,
        _id: { $ne: user.id },
      })
        .select("_id")
        .lean();
      if (conflict) {
        return NextResponse.json(
          { error: "This roll number is already linked to another account." },
          { status: 409 }
        );
      }
      updateSet.rollNumber = parsed.rollNumber;
      updateSet.joiningYear = parsed.joiningYear;
      updateSet.graduationYear = parsed.graduationYear;
      if (parsed.branch) updateSet.branch = parsed.branch;
      updateSet.degree = parsed.degree;
    }

    await User.updateOne({ _id: user.id }, { $set: updateSet });

    await logAudit({
      req,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "REQUEST_CLAIM_VERIFICATION",
      targetType: "Alumnus",
      targetId: candidate._id.toString(),
      diff: {
        alumnusName: candidate.name,
        memberRole: user.memberRole,
        rollNumber: updateSet.rollNumber ?? user.rollNumber ?? null,
      },
    });

    return NextResponse.json({
      success: true,
      verificationStatus: updateSet.verificationStatus,
      pendingClaim: {
        id: candidate._id.toString(),
        name: candidate.name,
        linkedinUrl: candidate.linkedinUrl ?? null,
      },
    });
  },
  { key: "alumni:claim", maxRequests: 15, window: "1 h" }
);

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const nextStatus = user.verificationStatus === "pending" ? "unverified" : user.verificationStatus;

  await User.updateOne(
    { _id: user.id },
    {
      $set: { verificationStatus: nextStatus },
      $unset: { pendingClaimAlumnusId: 1 },
    }
  );

  return NextResponse.json({ success: true, verificationStatus: nextStatus });
}
