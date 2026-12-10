import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import MentorshipRequest from "@/models/MentorshipRequest";
import User from "@/models/User";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const me = await User.findById(user.id).select("blockedUsers").lean();
  const myBlocked = (me?.blockedUsers ?? []).map((id) => id.toString());

  const mentors = await User.find({
    memberRole: "alumni",
    verificationStatus: "verified",
    "privacy.openToMentorship": true,
    _id: { $ne: user.id, $nin: myBlocked },
    blockedUsers: { $ne: new Types.ObjectId(user.id) },
  })
    .select("name branch graduationYear company city headline skills privacy")
    .sort({ graduationYear: -1 })
    .lean();

  return NextResponse.json({
    mentors: mentors.map((m) => ({
      id: m._id.toString(),
      name: m.name ?? "IIITL Alumni",
      branch: m.branch ?? null,
      graduationYear: m.graduationYear ?? null,
      company: m.privacy?.showCompany === false ? null : m.company ?? null,
      city: m.privacy?.showCity === false ? null : m.city ?? null,
      headline: m.headline ?? null,
      skills: m.skills ?? [],
    })),
  });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let body: { mentorId?: unknown; topic?: unknown; message?: unknown };
    try {
      body = (await req.json()) as { mentorId?: unknown; topic?: unknown; message?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const mentorId = typeof body.mentorId === "string" ? body.mentorId : "";
    const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 140) : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";

    if (!Types.ObjectId.isValid(mentorId) || !topic || !message) {
      return NextResponse.json(
        { error: "Valid mentor, topic, and message are required." },
        { status: 400 }
      );
    }

    if (mentorId === user.id) {
      return NextResponse.json({ error: "You cannot mentor yourself." }, { status: 400 });
    }

    await connectDB();

    const [me, mentor] = await Promise.all([
      User.findById(user.id).select("blockedUsers").lean(),
      User.findById(mentorId).select("email name privacy blockedUsers verificationStatus memberRole").lean(),
    ]);

    if (!mentor || mentor.memberRole !== "alumni" || !mentor.privacy?.openToMentorship) {
      return NextResponse.json({ error: "Mentor is not available." }, { status: 404 });
    }

    const blockedByMentor = (mentor.blockedUsers ?? []).some((id) => id.toString() === user.id);
    const blockedByMe = (me?.blockedUsers ?? []).some((id) => id.toString() === mentorId);
    if (blockedByMentor || blockedByMe) {
      return NextResponse.json({ error: "Cannot message this member." }, { status: 403 });
    }

    const request = await MentorshipRequest.create({
      studentId: user.id,
      mentorId: mentor._id,
      topic,
      message,
      status: "pending",
    });

    const authUrl = process.env.AUTH_URL ?? "http://localhost:3000";
    const dashboardUrl = new URL("/dashboard/alumni", authUrl);
    after(async () => {
      await sendEmail({
        to: mentor.email,
        subject: `New IIITL Mentorship Request: ${topic}`,
        text: `${user.name ?? "An IIITL member"} (${[user.branch, user.graduationYear].filter(Boolean).join(" ") || "Member"}) sent you a mentorship request.\n\nTopic: ${topic}\n\nMessage:\n${message}\n\nRespond inside the IIITL Alumni portal (your email address stays private): ${dashboardUrl}`,
      });
    });

    return NextResponse.json({ success: true, id: request._id.toString() }, { status: 201 });
  },
  { key: "mentorship:create", maxRequests: 10, window: "1 h" }
);
