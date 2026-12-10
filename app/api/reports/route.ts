import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import UserReport from "@/models/UserReport";

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let body: { reportedUserId?: unknown; threadId?: unknown; reason?: unknown; details?: unknown };
    try {
      body = (await req.json()) as {
        reportedUserId?: unknown;
        threadId?: unknown;
        reason?: unknown;
        details?: unknown;
      };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const reportedUserId = typeof body.reportedUserId === "string" ? body.reportedUserId : "";
    const threadId = typeof body.threadId === "string" && Types.ObjectId.isValid(body.threadId) ? body.threadId : undefined;
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 120) : "";
    const details = typeof body.details === "string" ? body.details.trim().slice(0, 2000) : undefined;

    if (!Types.ObjectId.isValid(reportedUserId) || !reason || reportedUserId === user.id) {
      return NextResponse.json({ error: "Valid reported user and reason are required." }, { status: 400 });
    }

    await connectDB();
    const report = await UserReport.create({
      reporterId: user.id,
      reportedUserId,
      threadId,
      reason,
      details,
      status: "open",
    });

    return NextResponse.json({ success: true, id: report._id.toString() }, { status: 201 });
  },
  { key: "reports:create", maxRequests: 10, window: "1 h" }
);
