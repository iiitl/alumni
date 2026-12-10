import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "crypto";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { normalizeEmail } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import User from "@/models/User";
import AppToken from "@/models/AppToken";

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const authUrl = process.env.AUTH_URL;
    if (!authUrl) {
      return NextResponse.json({ error: "AUTH_URL is not configured." }, { status: 500 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const email = normalizeEmail(body.email);
    if (!email || !email.includes("@") || email.length > 254) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (email === user.email) {
      return NextResponse.json({ error: "That is already your primary email." }, { status: 400 });
    }

    await connectDB();

    const conflict = await User.findOne({
      $or: [{ email }, { additionalEmails: { $elemMatch: { email, verified: true } } }],
    })
      .select("_id")
      .lean();
    if (conflict) {
      return NextResponse.json(
        { error: "This email address is already linked to an account." },
        { status: 409 }
      );
    }

    await User.updateOne(
      { _id: user.id },
      { $pull: { additionalEmails: { email } } }
    );
    await User.updateOne(
      { _id: user.id },
      { $push: { additionalEmails: { email, verified: false, addedAt: new Date() } } }
    );

    const rawToken = randomUUID();
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    await AppToken.create({
      tokenHash,
      purpose: "personal_email",
      userId: user.id,
      email,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = new URL("/verify-personal-email", authUrl);
    verifyUrl.searchParams.set("token", rawToken);

    const sent = await sendEmail({
      to: email,
      subject: "Verify your personal recovery email — IIITL Alumni",
      text: `Confirm this personal email address for your IIITL Alumni account: ${verifyUrl}`,
      html: `<p><a href="${verifyUrl}">Verify your personal recovery email</a></p>`,
    });

    return NextResponse.json({
      success: true,
      emailSent: sent,
    });
  },
  { key: "profile:emails:add", maxRequests: 10, window: "1 h" }
);

export const DELETE = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const email = normalizeEmail(req.nextUrl.searchParams.get("email"));
    if (!email) {
      return NextResponse.json({ error: "Email parameter is required." }, { status: 400 });
    }

    await connectDB();
    await User.updateOne(
      { _id: user.id },
      { $pull: { additionalEmails: { email } } }
    );

    return NextResponse.json({ success: true });
  },
  { key: "profile:emails:del", maxRequests: 20, window: "1 h" }
);
