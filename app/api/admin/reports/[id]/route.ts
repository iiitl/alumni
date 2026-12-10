import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import UserReport from "@/models/UserReport";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
    }

    const body = (await req.json()) as { status?: unknown };
    if (
      body.status !== "reviewed" &&
      body.status !== "dismissed" &&
      body.status !== "action_taken"
    ) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    await connectDB();
    const updated = await UserReport.findByIdAndUpdate(
      id,
      { $set: { status: body.status } },
      { new: true }
    ).lean();
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "REVIEW_USER_REPORT",
      targetType: "UserReport",
      targetId: id,
      diff: { status: body.status, reportedUserId: updated.reportedUserId.toString() },
    });

    return NextResponse.json({ success: true, status: updated.status });
  },
  { key: "admin:reports:patch", maxRequests: 30, window: "1 m" }
);
