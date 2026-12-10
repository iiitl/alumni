import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import MessageThread from "@/models/MessageThread";
import Message from "@/models/Message";
import User from "@/models/User";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ threadId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { threadId } = await context.params;
  if (!Types.ObjectId.isValid(threadId)) {
    return NextResponse.json({ error: "Invalid thread ID." }, { status: 400 });
  }

  await connectDB();
  const thread = await MessageThread.findOne({
    _id: threadId,
    participants: user.id,
  }).lean();

  if (!thread) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const messages = await Message.find({ threadId: thread._id })
    .sort({ createdAt: 1 })
    .lean();

  return NextResponse.json({
    thread: {
      id: thread._id.toString(),
      subject: thread.subject,
      contextType: thread.contextType,
    },
    messages: messages.map((m) => ({
      id: m._id.toString(),
      senderId: m.senderId.toString(),
      body: m.body,
      createdAt: m.createdAt?.toISOString() ?? "",
    })),
  });
}

export const POST = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ threadId: string }> }) => {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { threadId } = await context.params;
    if (!Types.ObjectId.isValid(threadId)) {
      return NextResponse.json({ error: "Invalid thread ID." }, { status: 400 });
    }

    let body: { body?: unknown };
    try {
      body = (await req.json()) as { body?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const text = typeof body.body === "string" ? body.body.trim().slice(0, 4000) : "";
    if (!text) {
      return NextResponse.json({ error: "Message body cannot be empty." }, { status: 400 });
    }

    await connectDB();
    const thread = await MessageThread.findOne({
      _id: threadId,
      participants: user.id,
    });
    if (!thread) return NextResponse.json({ error: "Thread not found." }, { status: 404 });

    const otherParticipantIds = thread.participants.filter((p) => p.toString() !== user.id);
    const participants = await User.find({ _id: { $in: thread.participants } })
      .select("email name blockedUsers")
      .lean();

    for (const p of participants) {
      if (p._id.toString() === user.id) {
        const blockedOther = (p.blockedUsers ?? []).some((b) =>
          otherParticipantIds.some((o) => o.toString() === b.toString())
        );
        if (blockedOther) {
          return NextResponse.json(
            { error: "Unblock this member before sending messages." },
            { status: 403 }
          );
        }
      } else {
        const blockedMe = (p.blockedUsers ?? []).some((b) => b.toString() === user.id);
        if (blockedMe) {
          return NextResponse.json(
            { error: "This member is no longer accepting messages in this thread." },
            { status: 403 }
          );
        }
      }
    }

    const saved = await Message.create({
      threadId: thread._id,
      senderId: user.id,
      body: text,
    });

    thread.lastMessageAt = new Date();
    thread.lastMessagePreview = text.slice(0, 120);
    await thread.save();

    const recipients = participants.filter((p) => p._id.toString() !== user.id);
    const authUrl = process.env.AUTH_URL ?? "http://localhost:3000";
    const threadUrl = new URL(`/messages/${thread._id.toString()}`, authUrl);

    if (recipients.length > 0) {
      after(async () => {
        for (const r of recipients) {
          await sendEmail({
            to: r.email,
            subject: `New message on IIITL Alumni: ${thread.subject}`,
            text: `${user.name ?? "An IIITL member"} sent a message in "${thread.subject}".\n\nPreview: ${text.slice(0, 200)}\n\nReply safely inside the site: ${threadUrl}`,
          });
        }
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: {
          id: saved._id.toString(),
          senderId: user.id,
          body: saved.body,
          createdAt: saved.createdAt?.toISOString() ?? new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  },
  { key: "messages:send", maxRequests: 30, window: "1 m" }
);
