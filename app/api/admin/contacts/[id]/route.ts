import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import ContactMessage from "@/models/ContactMessage";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid contact ID." }, { status: 400 });
    }

    const body = (await req.json()) as { status?: unknown };
    if (body.status !== "new" && body.status !== "reviewed" && body.status !== "resolved") {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    await connectDB();
    const msg = await ContactMessage.findByIdAndUpdate(
      id,
      { $set: { status: body.status } },
      { new: true }
    ).lean();
    if (!msg) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "UPDATE_CONTACT_STATUS",
      targetType: "ContactMessage",
      targetId: id,
      diff: { status: body.status },
    });

    return NextResponse.json({ success: true, status: msg.status });
  },
  { key: "admin:contacts:patch", maxRequests: 30, window: "1 m" }
);
