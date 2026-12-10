import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import Alumnus from "@/models/Alumnus";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid alumnus ID" }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const nextStatus = body.verificationStatus;
    if (
      nextStatus !== "approved" &&
      nextStatus !== "rejected" &&
      nextStatus !== "pending"
    ) {
      return NextResponse.json(
        { error: "verificationStatus must be 'approved', 'rejected', or 'pending'." },
        { status: 400 }
      );
    }

    await connectDB();
    const record = await Alumnus.findById(id);
    if (!record) {
      return NextResponse.json({ error: "Alumnus record not found" }, { status: 404 });
    }

    if (record.verificationStatus === "claimed") {
      return NextResponse.json(
        { error: "Claimed profiles belong to the alumnus and cannot be overwritten." },
        { status: 409 }
      );
    }

    const oldStatus = record.verificationStatus;
    record.verificationStatus = nextStatus;
    await record.save();

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action:
        nextStatus === "approved"
          ? "APPROVE_ALUMNUS"
          : nextStatus === "rejected"
            ? "REJECT_ALUMNUS"
            : "RESET_ALUMNUS_REVIEW",
      targetType: "Alumnus",
      targetId: record._id.toString(),
      diff: {
        name: record.name,
        oldStatus,
        newStatus: nextStatus,
        iiitlEducationFound: record.iiitlEducationFound ?? null,
      },
    });

    return NextResponse.json({
      success: true,
      alumnus: {
        id: record._id.toString(),
        verificationStatus: record.verificationStatus,
      },
    });
  },
  { key: "admin:alumni:review", maxRequests: 60, window: "1 m" }
);
