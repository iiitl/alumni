import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { DashboardShell } from "@/components/DashboardShell";
import MentorshipRequest from "@/models/MentorshipRequest";
import ReferralRequest from "@/models/ReferralRequest";
import EventRsvp from "@/models/EventRsvp";
import JobModel from "@/models/Job";
import EventModel from "@/models/Event";
import Alumnus from "@/models/Alumnus";
import User from "@/models/User";

export const metadata = { title: "Student Dashboard" };
export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboardingCompleted || !user.memberRole) redirect("/onboarding");
  if (user.memberRole !== "student" && user.role === "user") {
    redirect(`/dashboard/${user.memberRole}`);
  }

  await connectDB();

  const [
    mentorships,
    referrals,
    rsvps,
    mentors,
    openJobsCount,
    upcomingEventsCount,
    pendingClaim,
  ] = await Promise.all([
    MentorshipRequest.find({ studentId: user.id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("mentorId", "name company branch graduationYear")
      .lean(),
    ReferralRequest.find({ applicantId: user.id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("jobId", "title company location")
      .lean(),
    EventRsvp.find({ userId: user.id, status: "going" })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("eventId", "slug title date location")
      .lean(),
    User.find({
      memberRole: "alumni",
      verificationStatus: "verified",
      "privacy.openToMentorship": true,
    })
      .select("name branch graduationYear company city headline")
      .limit(4)
      .lean(),
    JobModel.countDocuments({ status: "open" }),
    EventModel.countDocuments({ status: "published" }),
    user.pendingClaimAlumnusId
      ? Alumnus.findById(user.pendingClaimAlumnusId).select("name").lean()
      : null,
  ]);

  return (
    <DashboardShell
      user={user}
      title={`Welcome, ${user.name ?? "Student"}`}
      subtitle={[
        user.rollNumber ? `Roll: ${user.rollNumber}` : null,
        user.branch ? `Branch: ${user.branch}` : null,
        user.joiningYear ? `Joined: ${user.joiningYear}` : null,
        user.graduationYear ? `Class of ${user.graduationYear}` : null,
      ]
        .filter(Boolean)
        .join(" · ") || "IIIT Lucknow Undergraduate Portal"}
    >
      <div className="space-y-8">
        {/* Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              MY MENTORSHIPS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{mentorships.length}</div>
            <Link href="/mentorship" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              Find mentors →
            </Link>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              REFERRAL REQUESTS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{referrals.length}</div>
            <Link href="/jobs" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              {openJobsCount} open roles →
            </Link>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              EVENT RSVPS
            </div>
            <div className="mt-2 font-serif text-3xl text-foreground">{rsvps.length}</div>
            <Link href="/events" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
              {upcomingEventsCount} published events →
            </Link>
          </div>
          <div className="rounded-[4px] border border-border bg-surface p-5">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              ADMIN VERIFICATION
            </div>
            <div className="mt-2 font-serif text-2xl capitalize text-foreground">
              {user.verificationStatus === "pending" ? "Pending Review" : user.verificationStatus}
            </div>
            {user.verificationStatus === "verified" ? (
              <p className="mt-2 font-mono text-xs text-muted">
                {user.rollNumber ?? "Verified by Administrator"}
              </p>
            ) : pendingClaim ? (
              <Link href="/claim" className="mt-2 inline-block font-mono text-xs text-brand hover:underline">
                Claiming {pendingClaim.name} →
              </Link>
            ) : (
              <Link href="/claim" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
                Claim profile &amp; request verification →
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Mentorship Requests */}
          <section className="rounded-[4px] border border-border bg-background p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-normal">My Mentorship Requests</h2>
              <Link href="/mentorship" className="font-mono text-xs text-accent hover:underline">
                Browse Mentors →
              </Link>
            </div>

            <div className="mt-4 divide-y divide-border">
              {mentorships.map((m) => {
                const mentor = m.mentorId as unknown as {
                  name?: string;
                  company?: string;
                  graduationYear?: number;
                } | null;
                return (
                  <div key={m._id.toString()} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="font-medium text-foreground">{m.topic}</div>
                      <div className="text-xs text-muted">
                        Mentor: {mentor?.name ?? "Alumni"}{" "}
                        {mentor?.company ? `· ${mentor.company}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                        {m.status}
                      </span>
                      {m.threadId && (
                        <Link
                          href={`/messages/${m.threadId.toString()}`}
                          className="font-mono text-xs text-brand underline"
                        >
                          Thread
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
              {mentorships.length === 0 && (
                <p className="py-6 text-sm text-muted">
                  You haven&apos;t requested mentorship yet. Visit the{" "}
                  <Link href="/mentorship" className="text-accent underline">
                    mentorship directory
                  </Link>{" "}
                  to connect privately with alumni.
                </p>
              )}
            </div>
          </section>

          {/* Referral Requests */}
          <section className="rounded-[4px] border border-border bg-background p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-normal">My Job Referrals</h2>
              <Link href="/jobs" className="font-mono text-xs text-accent hover:underline">
                Jobs Board →
              </Link>
            </div>

            <div className="mt-4 divide-y divide-border">
              {referrals.map((r) => {
                const job = r.jobId as unknown as {
                  title?: string;
                  company?: string;
                  location?: string;
                } | null;
                return (
                  <div key={r._id.toString()} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="font-medium text-foreground">{job?.title ?? "Job Role"}</div>
                      <div className="text-xs text-muted">
                        {job?.company ?? ""} {job?.location ? `· ${job.location}` : ""}
                      </div>
                    </div>
                    <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                      {r.status}
                    </span>
                  </div>
                );
              })}
              {referrals.length === 0 && (
                <p className="py-6 text-sm text-muted">
                  No referral requests submitted yet. Explore open roles on the{" "}
                  <Link href="/jobs" className="text-accent underline">
                    alumni jobs board
                  </Link>
                  .
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Recommended Mentors */}
          <section className="rounded-[4px] border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-normal">Available Alumni Mentors</h2>
              <Link href="/mentorship" className="font-mono text-xs text-brand hover:underline">
                View All →
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {mentors.map((mentor) => (
                <div
                  key={mentor._id.toString()}
                  className="rounded-[4px] border border-border bg-background p-4"
                >
                  <div className="font-serif text-lg font-medium">{mentor.name}</div>
                  <div className="font-mono text-[11px] text-brand uppercase">
                    {[mentor.branch, mentor.graduationYear].filter(Boolean).join(" · ") || "Alumni"}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {[mentor.company, mentor.city].filter(Boolean).join(" · ") || mentor.headline || "IIITL Mentor"}
                  </p>
                </div>
              ))}
              {mentors.length === 0 && (
                <p className="col-span-2 py-4 text-sm text-muted">
                  Verified alumni who opt into mentorship will appear here.
                </p>
              )}
            </div>
          </section>

          {/* My Event RSVPs */}
          <section className="rounded-[4px] border border-border bg-background p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-normal">My Upcoming RSVPs</h2>
              <Link href="/events" className="font-mono text-xs text-accent hover:underline">
                Events →
              </Link>
            </div>
            <div className="mt-4 divide-y divide-border">
              {rsvps.map((item) => {
                const ev = item.eventId as unknown as {
                  slug?: string;
                  title?: string;
                  date?: string;
                  location?: string;
                } | null;
                return (
                  <div key={item._id.toString()} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link
                        href={`/events/${ev?.slug ?? item.eventSlug}`}
                        className="font-medium text-foreground hover:text-accent"
                      >
                        {ev?.title ?? item.eventSlug}
                      </Link>
                      <div className="text-xs text-muted">
                        {[ev?.date, ev?.location].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-status-active uppercase">GOING</span>
                  </div>
                );
              })}
              {rsvps.length === 0 && (
                <p className="py-6 text-sm text-muted">No event RSVPs yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
