import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import User from "@/models/User";
import EventRsvp from "@/models/EventRsvp";
import JobModel from "@/models/Job";
import ReferralRequest from "@/models/ReferralRequest";
import MentorshipRequest from "@/models/MentorshipRequest";
import Message from "@/models/Message";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const [profile, rsvps, jobsPosted, referralRequests, mentorships, messagesSent] =
    await Promise.all([
      User.findById(user.id).select("-hashedPassword").lean(),
      EventRsvp.find({ userId: user.id }).lean(),
      JobModel.find({ postedBy: user.id }).lean(),
      ReferralRequest.find({ applicantId: user.id }).lean(),
      MentorshipRequest.find({
        $or: [{ studentId: user.id }, { mentorId: user.id }],
      }).lean(),
      Message.find({ senderId: user.id }).lean(),
    ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    profile,
    eventRsvps: rsvps,
    jobsPosted,
    referralRequests,
    mentorshipRequests: mentorships,
    messagesSent,
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="iiitl-alumni-data-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
