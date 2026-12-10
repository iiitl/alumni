import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { parseIiitlRoll } from "@/lib/iiitl-identity";
import { logAudit } from "@/utils/auditLogger";
import User from "@/models/User";

const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/g;

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(CONTROL_CHARS, " ").trim().slice(0, maxLen);
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.verificationStatus === "verified") {
      return NextResponse.json(
        { error: "Your account is already verified." },
        { status: 400 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const note = cleanText(body.note, 500);
    await connectDB();

    if (user.memberRole === "faculty") {
      const department = cleanText(body.department, 120) || user.department || "";
      const designation = cleanText(body.designation, 120) || user.designation || "Faculty";
      if (!department) {
        return NextResponse.json(
          { error: "Please enter your department before requesting verification." },
          { status: 400 }
        );
      }

      await User.updateOne(
        { _id: user.id },
        {
          $set: {
            department,
            designation,
            verificationNote: note || undefined,
            verificationStatus: "pending",
            verificationRequestedAt: new Date(),
            onboardingCompleted: true,
          },
          $unset: { pendingClaimAlumnusId: 1 },
        }
      );

      await logAudit({
        req,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "REQUEST_FACULTY_VERIFICATION",
        targetType: "User",
        targetId: user.id,
        diff: { department, designation },
      });

      return NextResponse.json({ success: true, verificationStatus: "pending" });
    }

    const updateSet: Record<string, unknown> = {
      verificationStatus: "pending",
      verificationRequestedAt: new Date(),
      onboardingCompleted: true,
    };
    if (note) {
      updateSet.verificationNote = note;
    }

    const rawRoll = cleanText(body.rollNumber, 32);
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
      if (!user.memberRole) updateSet.memberRole = parsed.inferredMemberRole;
    }

    await User.updateOne({ _id: user.id }, { $set: updateSet });

    await logAudit({
      req,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "REQUEST_MEMBER_VERIFICATION",
      targetType: "User",
      targetId: user.id,
      diff: { memberRole: user.memberRole, rollNumber: updateSet.rollNumber ?? user.rollNumber ?? null },
    });

    return NextResponse.json({ success: true, verificationStatus: "pending" });
  },
  { key: "verification:request", maxRequests: 10, window: "1 h" }
);
