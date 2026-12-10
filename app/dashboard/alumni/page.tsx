import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { DashboardShell } from "@/components/DashboardShell";
import MentorshipRequest from "@/models/MentorshipRequest";
import ReferralRequest from "@/models/ReferralRequest";
import JobModel from "@/models/Job";
import EventRsvp from "@/models/EventRsvp";
import Alumnus from "@/models/Alumnus";
import AlumniDashboardClient, {
  type IncomingMentorshipRow,
  type IncomingReferralRow,
} from "@/app/dashboard/alumni/AlumniDashboardClient";

export const metadata = { title: "Alumni Dashboard" };
export const dynamic = "force-dynamic";

export default async function AlumniDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted || !user.memberRole) redirect("/onboarding");
  if (user.memberRole !== "alumni" && user.role === "user") {
    redirect(`/dashboard/${user.memberRole}`);
  }

  await connectDB();

  const [linkedAlumnus, pendingClaim, mentorshipDocs, referralDocs, postedJobsCount, rsvpCount] =
    await Promise.all([
      user.alumnusId ? Alumnus.findById(user.alumnusId).select("name batch branch company").lean() : null,
      user.pendingClaimAlumnusId
        ? Alumnus.findById(user.pendingClaimAlumnusId).select("name").lean()
        : null,
      MentorshipRequest.find({ mentorId: user.id })
        .sort({ createdAt: -1 })
        .limit(25)
        .populate("studentId", "name branch graduationYear rollNumber")
        .lean(),
      ReferralRequest.find({ posterId: user.id })
        .sort({ createdAt: -1 })
        .limit(25)
        .populate("applicantId", "name branch graduationYear rollNumber")
        .populate("jobId", "title")
        .lean(),
      JobModel.countDocuments({ postedBy: user.id }),
      EventRsvp.countDocuments({ userId: user.id, status: "going" }),
    ]);

  const initialMentorships: IncomingMentorshipRow[] = mentorshipDocs.map((m) => {
    const stu = m.studentId as unknown as {
      name?: string;
      branch?: string;
      graduationYear?: number;
      rollNumber?: string;
    } | null;
    return {
      id: m._id.toString(),
      studentName: stu?.name ?? "IIITL Student",
      studentCohort:
        [stu?.branch, stu?.graduationYear, stu?.rollNumber].filter(Boolean).join(" · ") ||
        "Student",
      topic: m.topic,
      message: m.message,
      status: m.status,
      threadId: m.threadId ? m.threadId.toString() : null,
    };
  });

  const initialReferrals: IncomingReferralRow[] = referralDocs.map((r) => {
    const app = r.applicantId as unknown as {
      name?: string;
      branch?: string;
      graduationYear?: number;
    } | null;
    const job = r.jobId as unknown as { title?: string } | null;
    return {
      id: r._id.toString(),
      jobTitle: job?.title ?? "Job Listing",
      applicantName: app?.name ?? "Applicant",
      applicantCohort:
        [app?.branch, app?.graduationYear].filter(Boolean).join(" · ") || "IIITL Member",
      resumeUrl: r.resumeUrl ?? null,
      coverNote: r.coverNote,
      status: r.status,
    };
  });

  return (
    <DashboardShell
      user={user}
      title={`Welcome back, ${user.name ?? "Alumnus"}`}
      subtitle={[
        user.rollNumber ? `Roll: ${user.rollNumber}` : null,
        user.branch ? `Branch: ${user.branch}` : null,
        user.graduationYear ? `Class of ${user.graduationYear}` : null,
        user.company ? user.company : null,
      ]
        .filter(Boolean)
        .join(" · ") || "IIIT Lucknow Alumni Workspace"}
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              DIRECTORY CLAIM
            </div>
            <div className="mt-2 font-serif text-2xl text-foreground">
              {linkedAlumnus ? "Claimed ✓" : pendingClaim ? "Pending Review" : "Unclaimed"}
            </div>
            <Link
              href={linkedAlumnus ? "/profile/edit" : "/claim"}
              className="mt-2 inline-block font-mono text-xs text-accent hover:underline"
            >
              {linkedAlumnus
                ? "Edit directory profile →"
                : pendingClaim
                  ? `Review claim (${pendingClaim.name}) →`
                  : "Claim your directory record →"}
            </Link>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              JOBS POSTED
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{postedJobsCount}</div>
            <Link href="/jobs" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              Post a role →
            </Link>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              MENTORSHIP REQUESTS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">
              {initialMentorships.length}
            </div>
            <span className="mt-2 inline-block font-mono text-xs text-muted">
              Relayed safely by email
            </span>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              EVENT RSVPS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{rsvpCount}</div>
            <Link href="/events" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              Browse events →
            </Link>
          </div>
        </div>

        <AlumniDashboardClient
          initialOpenToMentorship={user.privacy.openToMentorship}
          initialMentorships={initialMentorships}
          initialReferrals={initialReferrals}
        />
      </div>
    </DashboardShell>
  );
}
