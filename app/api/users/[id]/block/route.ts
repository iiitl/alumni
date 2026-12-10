import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import User from "@/models/User";

export const POST = withRateLimit(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id) || id === user.id) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    await connectDB();
    const me = await User.findById(user.id);
    if (!me) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const existing = me.blockedUsers ?? [];
    const isBlocked = existing.some((b) => b.toString() === id);

    if (isBlocked) {
      me.blockedUsers = existing.filter((b) => b.toString() !== id);
    } else {
      me.blockedUsers = [...existing, new Types.ObjectId(id)];
    }
    await me.save();

    return NextResponse.json({ success: true, blocked: !isBlocked });
  },
  { key: "users:block", maxRequests: 20, window: "15 m" }
);
