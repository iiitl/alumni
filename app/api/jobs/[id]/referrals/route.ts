import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import JobModel from "@/models/Job";
import ReferralRequest from "@/models/ReferralRequest";
import User from "@/models/User";

export const POST = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to request a referral." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const coverNote = typeof body.coverNote === "string" ? body.coverNote.trim().slice(0, 2000) : "";
    const resumeRaw = typeof body.resumeUrl === "string" ? body.resumeUrl.trim() : "";
    const resumeUrl = /^https?:\/\//i.test(resumeRaw) ? resumeRaw.slice(0, 300) : undefined;

    if (!coverNote) {
      return NextResponse.json({ error: "Cover note is required." }, { status: 400 });
    }

    await connectDB();
    const job = await JobModel.findOne({ _id: id, status: "open" }).lean();
    if (!job) {
      return NextResponse.json({ error: "Job listing not found." }, { status: 404 });
    }

    if (job.postedBy.toString() === user.id) {
      return NextResponse.json(
        { error: "You cannot request a referral on your own listing." },
        { status: 400 }
      );
    }

    try {
      await ReferralRequest.create({
        jobId: job._id,
        applicantId: user.id,
        posterId: job.postedBy,
        resumeUrl,
        coverNote,
        status: "pending",
      });
    } catch (error) {
      if ((error as { code?: unknown }).code === 11000) {
        return NextResponse.json(
          { error: "You have already requested a referral for this role." },
          { status: 409 }
        );
      }
      throw error;
    }

    const poster = await User.findById(job.postedBy).select("email name").lean();
    if (poster?.email) {
      const authUrl = process.env.AUTH_URL ?? "http://localhost:3000";
      const dashboardUrl = new URL("/dashboard", authUrl);
      after(async () => {
        await sendEmail({
          to: poster.email,
          subject: `New IIITL Referral Request: ${job.title} @ ${job.company}`,
          text: `${user.name ?? "An IIITL member"} (${[user.branch, user.graduationYear].filter(Boolean).join(" ") || "IIITL"}) requested a referral for ${job.title}.\n\nCover note:\n${coverNote}\n\nReview in your dashboard: ${dashboardUrl}`,
        });
      });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  },
  { key: "jobs:referral:create", maxRequests: 20, window: "1 h" }
);
