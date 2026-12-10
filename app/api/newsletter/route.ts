import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { normalizeEmail } from "@/lib/auth-utils";
import { withRateLimit } from "@/lib/with-ratelimit";
import NewsletterSubscriber from "@/models/NewsletterSubscriber";

export const POST = withRateLimit(
  async (req: NextRequest) => {
    let body: { email?: unknown };
    try {
      body = (await req.json()) as { email?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const email = normalizeEmail(body.email);
    if (!email || !email.includes("@") || email.length > 254) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    await connectDB();
    await NewsletterSubscriber.updateOne(
      { email },
      { $setOnInsert: { email } },
      { upsert: true }
    );

    return NextResponse.json({ success: true, email });
  },
  { key: "newsletter:subscribe", maxRequests: 10, window: "15 m" }
);
