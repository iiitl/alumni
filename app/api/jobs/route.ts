import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { getOpenJobs } from "@/lib/jobs";
import { withRateLimit } from "@/lib/with-ratelimit";
import JobModel, { type JobLevel, type JobType } from "@/models/Job";

export async function GET() {
  const jobs = await getOpenJobs();
  return NextResponse.json({ jobs });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to post a role." }, { status: 401 });
    }

    if (user.verificationStatus !== "verified" && user.role === "user") {
      return NextResponse.json(
        { error: "Complete member verification before posting a role." },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 140) : "";
    const company = typeof body.company === "string" ? body.company.trim().slice(0, 120) : "";
    const location = typeof body.location === "string" ? body.location.trim().slice(0, 120) : "";
    const workMode =
      body.workMode === "Remote" || body.workMode === "Hybrid" || body.workMode === "On-site"
        ? body.workMode
        : "Hybrid";
    const type: JobType =
      body.type === "Full-time" ||
      body.type === "Internship" ||
      body.type === "Research / Fellow" ||
      body.type === "Founding Team"
        ? body.type
        : "Full-time";
    const level: JobLevel =
      body.level === "intern" ||
      body.level === "mid" ||
      body.level === "senior" ||
      body.level === "founding"
        ? body.level
        : "mid";
    const compensation =
      typeof body.compensation === "string" ? body.compensation.trim().slice(0, 80) : undefined;
    const experience =
      typeof body.experience === "string" ? body.experience.trim().slice(0, 80) : undefined;
    const description =
      typeof body.description === "string" ? body.description.trim().slice(0, 4000) : undefined;
    const applyUrlRaw = typeof body.applyUrl === "string" ? body.applyUrl.trim() : "";
    const applyUrl = /^https?:\/\//i.test(applyUrlRaw) ? applyUrlRaw.slice(0, 300) : undefined;
    const directReferral = body.directReferral !== false;

    const skills = Array.isArray(body.skills)
      ? body.skills
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => s.trim().slice(0, 40))
          .slice(0, 10)
      : typeof body.skills === "string"
        ? body.skills
            .split(",")
            .map((s) => s.trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 10)
        : [];

    if (!title || !company || !location) {
      return NextResponse.json(
        { error: "Title, company, and location are required." },
        { status: 400 }
      );
    }

    const batchTag = user.graduationYear ? `'${String(user.graduationYear).slice(-2)}` : null;
    const postedByLabel = [user.name ?? "IIITL Member", [batchTag, user.branch].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", ");

    await connectDB();
    const created = await JobModel.create({
      title,
      company,
      location,
      workMode,
      type,
      level,
      compensation,
      experience,
      skills,
      description,
      applyUrl,
      directReferral,
      postedBy: user.id,
      postedByLabel,
      status: "open",
    });

    return NextResponse.json(
      {
        success: true,
        job: {
          id: created._id.toString(),
          title: created.title,
          company: created.company,
          location: created.location,
          workMode: created.workMode,
          type: created.type,
          level: created.level,
          compensation: created.compensation ?? null,
          experience: created.experience ?? null,
          skills: created.skills,
          description: created.description ?? null,
          applyUrl: created.applyUrl ?? null,
          directReferral: created.directReferral,
          postedBy: created.postedByLabel,
          postedById: created.postedBy.toString(),
        },
      },
      { status: 201 }
    );
  },
  { key: "jobs:create", maxRequests: 15, window: "1 h" }
);
