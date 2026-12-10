import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import JobModel, { type JobLevel, type JobType } from "@/models/Job";

export type PublicJobItem = {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  type: JobType;
  level: JobLevel;
  compensation: string | null;
  experience: string | null;
  skills: string[];
  description: string | null;
  applyUrl: string | null;
  directReferral: boolean;
  postedBy: string;
  postedById: string;
};

export async function getOpenJobs(): Promise<PublicJobItem[]> {
  await connection();
  try {
    await connectDB();
    const docs = await JobModel.find({ status: "open" })
      .sort({ createdAt: -1 })
      .lean();

    return docs.map((j) => ({
      id: j._id.toString(),
      title: j.title,
      company: j.company,
      location: j.location,
      workMode: j.workMode,
      type: j.type,
      level: j.level,
      compensation: j.compensation ?? null,
      experience: j.experience ?? null,
      skills: j.skills ?? [],
      description: j.description ?? null,
      applyUrl: j.applyUrl ?? null,
      directReferral: Boolean(j.directReferral),
      postedBy: j.postedByLabel,
      postedById: j.postedBy.toString(),
    }));
  } catch (error) {
    console.error({ severity: "ERROR", event: "GET_JOBS_FAILED", error });
    return [];
  }
}
