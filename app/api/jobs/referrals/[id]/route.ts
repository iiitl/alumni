import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import ReferralRequest from "@/models/ReferralRequest";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid referral ID." }, { status: 400 });
    }

    let body: { status?: unknown };
    try {
      body = (await req.json()) as { status?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    if (body.status !== "referred" && body.status !== "declined") {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    await connectDB();
    const requestDoc = await ReferralRequest.findById(id);
    if (!requestDoc) {
      return NextResponse.json({ error: "Referral request not found." }, { status: 404 });
    }

    if (
      requestDoc.posterId.toString() !== user.id &&
      user.role !== "admin" &&
      user.role !== "owner"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    requestDoc.status = body.status;
    await requestDoc.save();

    return NextResponse.json({ success: true, status: requestDoc.status });
  },
  { key: "jobs:referral:patch", maxRequests: 30, window: "1 m" }
);
