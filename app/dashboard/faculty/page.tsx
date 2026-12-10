import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { DashboardShell } from "@/components/DashboardShell";
import User from "@/models/User";
import Alumnus from "@/models/Alumnus";
import JobModel from "@/models/Job";
import EventModel from "@/models/Event";
import MentorshipRequest from "@/models/MentorshipRequest";
import FacultyDashboardClient from "@/app/dashboard/faculty/FacultyDashboardClient";

export const metadata = { title: "Faculty Dashboard" };
export const dynamic = "force-dynamic";

export default async function FacultyDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted || !user.memberRole) redirect("/onboarding");
  if (user.memberRole !== "faculty" && user.role === "user") {
    redirect(`/dashboard/${user.memberRole}`);
  }

  await connectDB();

  const [
    verifiedStudentsCount,
    verifiedAlumniUsersCount,
    listedAlumniCount,
    openJobsCount,
    activeMentorshipsCount,
    branchStats,
    recentEvents,
  ] = await Promise.all([
    User.countDocuments({ memberRole: "student", verificationStatus: "verified" }),
    User.countDocuments({ memberRole: "alumni", verificationStatus: "verified" }),
    Alumnus.countDocuments({ verificationStatus: { $in: ["approved", "claimed"] } }),
    JobModel.countDocuments({ status: "open" }),
    MentorshipRequest.countDocuments({ status: "accepted" }),
    User.aggregate<{ _id: string | null; count: number }>([
      { $match: { branch: { $type: "string", $ne: "" } } },
      { $group: { _id: "$branch", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    EventModel.find({ status: "published" }).sort({ date: -1 }).limit(5).lean(),
  ]);

  const canPublish =
    user.verificationStatus === "verified" || user.role === "admin" || user.role === "owner";

  return (
    <DashboardShell
      user={user}
      title={`Faculty Portal · ${user.name ?? "Faculty"}`}
      subtitle={[user.designation ?? "Faculty", user.department ?? "IIIT Lucknow"]
        .filter(Boolean)
        .join(" · ")}
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              VERIFIED STUDENTS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">
              {verifiedStudentsCount}
            </div>
            <p className="mt-2 text-xs text-muted">Active undergraduate &amp; PG accounts</p>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              ALUMNI IN DIRECTORY
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">
              {listedAlumniCount}
            </div>
            <p className="mt-2 text-xs text-muted">
              +{verifiedAlumniUsersCount} verified member accounts
            </p>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              ACTIVE MENTORSHIPS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">
              {activeMentorshipsCount}
            </div>
            <p className="mt-2 text-xs text-muted">Accepted alumni-student pairs</p>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              ALUMNI JOB BOARD
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{openJobsCount}</div>
            <Link href="/jobs" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              View opportunities →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FacultyDashboardClient
              isVerified={canPublish}
              initialVerificationStatus={user.verificationStatus}
              initialDepartment={user.department ?? ""}
              initialDesignation={user.designation ?? ""}
              initialNote={user.verificationNote ?? ""}
            />
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-[4px] border border-border bg-background p-6">
              <h2 className="border-b border-border pb-3 font-serif text-2xl font-normal">
                Registered Members by Branch
              </h2>
              <div className="mt-4 space-y-2">
                {branchStats.map((b) => (
                  <div
                    key={b._id ?? "other"}
                    className="flex items-center justify-between border-b border-border/60 py-2 text-sm"
                  >
                    <span className="font-mono font-medium">{b._id ?? "Unspecified"}</span>
                    <span className="font-mono text-muted">{b.count}</span>
                  </div>
                ))}
                {branchStats.length === 0 && (
                  <p className="text-sm text-muted">No branch cohort records yet.</p>
                )}
              </div>
            </div>

            <div className="rounded-[4px] border border-border bg-background p-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-serif text-2xl font-normal">Recent Campus Events</h2>
                <Link href="/events" className="font-mono text-xs text-accent hover:underline">
                  All Events →
                </Link>
              </div>
              <div className="mt-4 divide-y divide-border">
                {recentEvents.map((ev) => (
                  <Link
                    key={ev._id.toString()}
                    href={`/events/${ev.slug}`}
                    className="block py-2.5 hover:text-accent"
                  >
                    <div className="font-medium text-foreground">{ev.title}</div>
                    <div className="font-mono text-xs text-muted">
                      {ev.date} · {ev.location}
                    </div>
                  </Link>
                ))}
                {recentEvents.length === 0 && (
                  <p className="py-4 text-sm text-muted">No published events in DB yet.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}
