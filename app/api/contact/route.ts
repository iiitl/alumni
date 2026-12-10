import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, getOwnerEmail } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/auth-utils";
import ContactMessage from "@/models/ContactMessage";
import User from "@/models/User";

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
    const email = normalizeEmail(body.email);
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 160) : undefined;
    const category =
      body.category === "meetup_proposal" ||
      body.category === "story_submission" ||
      body.category === "account_help"
        ? body.category
        : "general";

    if (!name || !email || !email.includes("@") || !message) {
      return NextResponse.json(
        { error: "Name, valid email, and message are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const saved = await ContactMessage.create({
      name,
      email,
      subject,
      message,
      category,
      userId: user?.id,
    });

    const admins = await User.find({ role: "admin" }).select("email").lean();
    const recipients = new Set<string>(
      admins.map((a) => a.email).filter(Boolean)
    );
    const ownerEmail = getOwnerEmail();
    if (ownerEmail) recipients.add(ownerEmail);

    if (recipients.size > 0) {
      after(async () => {
        for (const to of recipients) {
          await sendEmail({
            to,
            subject: `[IIITL Alumni Contact · ${category}] ${subject ?? name}`,
            text: `From: ${name} <${email}>\nCategory: ${category}\n\n${message}`,
          });
        }
      });
    }

    return NextResponse.json({ success: true, id: saved._id.toString() }, { status: 201 });
  },
  { key: "contact:submit", maxRequests: 5, window: "15 m" }
);
