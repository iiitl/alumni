import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import MentorshipRequest from "@/models/MentorshipRequest";
import MessageThread from "@/models/MessageThread";
import Message from "@/models/Message";
import User from "@/models/User";

export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid request ID." }, { status: 400 });
    }

    let body: { status?: unknown };
    try {
      body = (await req.json()) as { status?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    if (
      body.status !== "accepted" &&
      body.status !== "declined" &&
      body.status !== "completed"
    ) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    await connectDB();
    const requestDoc = await MentorshipRequest.findById(id);
    if (!requestDoc) {
      return NextResponse.json({ error: "Mentorship request not found." }, { status: 404 });
    }

    const isMentor = requestDoc.mentorId.toString() === user.id;
    const isAdmin = user.role === "admin" || user.role === "owner";
    if (!isMentor && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    requestDoc.status = body.status;

    if (body.status === "accepted" && !requestDoc.threadId) {
      const thread = await MessageThread.create({
        participants: [requestDoc.studentId, requestDoc.mentorId],
        subject: `Mentorship: ${requestDoc.topic}`,
        contextType: "mentorship",
        contextId: requestDoc._id,
        lastMessageAt: new Date(),
        lastMessagePreview: requestDoc.message.slice(0, 120),
      });

      await Message.create({
        threadId: thread._id,
        senderId: requestDoc.studentId,
        body: requestDoc.message,
      });

      requestDoc.threadId = thread._id;

      const student = await User.findById(requestDoc.studentId).select("email").lean();
      if (student?.email) {
        const authUrl = process.env.AUTH_URL ?? "http://localhost:3000";
        const threadUrl = new URL(`/messages/${thread._id.toString()}`, authUrl);
        after(async () => {
          await sendEmail({
            to: student.email,
            subject: `Mentorship accepted: ${requestDoc.topic}`,
            text: `${user.name ?? "Your alumni mentor"} accepted your mentorship request. Continue the conversation inside the site: ${threadUrl}`,
          });
        });
      }
    }

    await requestDoc.save();

    return NextResponse.json({
      success: true,
      status: requestDoc.status,
      threadId: requestDoc.threadId ? requestDoc.threadId.toString() : null,
    });
  },
  { key: "mentorship:patch", maxRequests: 30, window: "1 m" }
);
