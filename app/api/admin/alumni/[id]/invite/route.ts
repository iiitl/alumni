import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "crypto";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { normalizeEmail } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import { logAudit } from "@/utils/auditLogger";
import Alumnus from "@/models/Alumnus";
import AppToken from "@/models/AppToken";
import User from "@/models/User";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const POST = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const authUrl = process.env.AUTH_URL;
    if (!authUrl) {
      return NextResponse.json(
        { error: "Server configuration error: AUTH_URL is missing." },
        { status: 500 }
      );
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

    const email = normalizeEmail(body.email);
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    await connectDB();
    const [alumnus, existingUser] = await Promise.all([
      Alumnus.findById(id).lean(),
      User.findOne({ email }).select("_id").lean(),
    ]);

    if (!alumnus) {
      return NextResponse.json({ error: "Alumnus record not found" }, { status: 404 });
    }

    if (alumnus.verificationStatus !== "pending" && alumnus.verificationStatus !== "approved") {
      return NextResponse.json(
        { error: "Only unclaimed (pending or approved) alumni records can be invited." },
        { status: 409 }
      );
    }

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Ask the member to claim via /claim." },
        { status: 409 }
      );
    }

    const rawToken = randomUUID();
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    await AppToken.create({
      tokenHash,
      purpose: "alumnus_invite",
      alumnusId: alumnus._id,
      email,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const inviteUrl = new URL("/invite", authUrl);
    inviteUrl.searchParams.set("token", rawToken);

    const safeHtmlName = escapeHtml(alumnus.name);
    const sent = await sendEmail({
      to: email,
      subject: "Claim your IIIT Lucknow Alumni Network profile",
      text: `Hi ${alumnus.name},\n\nYou are invited to claim your profile on the IIITL Alumni Network: ${inviteUrl}\n\nThis link expires in 7 days.`,
      html: `<p>Hi ${safeHtmlName},</p><p>You are invited to claim your profile on the IIITL Alumni Network:</p><p><a href="${inviteUrl}">Claim your alumni profile</a></p><p>This one-time link expires in 7 days.</p>`,
    });

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "INVITE_ALUMNUS",
      targetType: "Alumnus",
      targetId: alumnus._id.toString(),
      diff: { inviteEmail: email, emailSent: sent },
    });

    return NextResponse.json({
      success: true,
      emailSent: sent,
      inviteUrl: process.env.NODE_ENV === "development" ? inviteUrl.toString() : undefined,
    });
  },
  { key: "admin:alumni:invite", maxRequests: 20, window: "1 m" }
);
