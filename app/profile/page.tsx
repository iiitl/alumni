import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { formatMemberRoleLabel } from "@/lib/iiitl-identity";
import { Section } from "@/components/Section";
import User from "@/models/User";
import Alumnus from "@/models/Alumnus";

export const metadata = { title: "My Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await connectDB();
  const [userDoc, linkedAlumnus, pendingClaim] = await Promise.all([
    User.findById(user.id).select("additionalEmails").lean(),
    user.alumnusId ? Alumnus.findById(user.alumnusId).select("name batch branch company").lean() : null,
    user.pendingClaimAlumnusId
      ? Alumnus.findById(user.pendingClaimAlumnusId).select("name").lean()
      : null,
  ]);

  const additionalEmails = userDoc?.additionalEmails ?? [];

  return (
    <Section className="py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[2px] border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand uppercase">
                {formatMemberRoleLabel(user.memberRole)}
              </span>
              {user.role !== "user" && (
                <span className="rounded-[2px] bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent uppercase">
                  {user.role}
                </span>
              )}
              <span className="rounded-[2px] border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] uppercase">
                {user.verificationStatus}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-4xl font-normal">{user.name ?? user.email}</h1>
            <p className="mt-1 font-mono text-sm text-muted">{user.email}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/profile/edit"
              className="rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Edit Profile &amp; Privacy
            </Link>
            <Link
              href="/dashboard"
              className="rounded-[4px] border border-border bg-background px-4 py-2 text-sm font-medium hover:border-foreground"
            >
              Dashboard
            </Link>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-[4px] border border-border bg-surface p-5 space-y-2 text-sm">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              ACADEMIC &amp; INSTITUTE RECORD
            </div>
            <div>Roll Number: <strong className="font-mono">{user.rollNumber ?? "—"}</strong></div>
            <div>Branch / Degree: <strong>{[user.degree, user.branch].filter(Boolean).join(" · ") || "—"}</strong></div>
            <div>Joining / Graduation: <strong>{[user.joiningYear, user.graduationYear].filter(Boolean).join(" → ") || "—"}</strong></div>
            {user.memberRole === "faculty" && (
              <div>Department: <strong>{[user.designation, user.department].filter(Boolean).join(" · ") || "—"}</strong></div>
            )}
          </div>

          <div className="rounded-[4px] border border-border bg-surface p-5 space-y-2 text-sm">
            <div className="font-mono text-[11px] font-semibold text-muted uppercase">
              CAREER &amp; VISIBILITY
            </div>
            <div>Organization: <strong>{user.company ?? "—"}</strong></div>
            <div>City: <strong>{user.city ?? "—"}</strong></div>
            <div>Mentorship: <strong>{user.privacy.openToMentorship ? "Open to Mentor" : "Not listed"}</strong></div>
            <div>
              {user.memberRole === "faculty" ? (
                <>
                  Admin Verification:{" "}
                  {user.verificationStatus === "verified" ? (
                    <strong className="text-status-active">Verified ✓</strong>
                  ) : (
                    <Link href="/dashboard/faculty#faculty-verification" className="text-accent underline">
                      {user.verificationStatus === "pending"
                        ? "Verification pending review →"
                        : "Request faculty verification →"}
                    </Link>
                  )}
                </>
              ) : (
                <>
                  Directory Record:{" "}
                  {linkedAlumnus ? (
                    <strong className="text-status-active">{linkedAlumnus.name}</strong>
                  ) : pendingClaim ? (
                    <Link href="/claim" className="text-brand underline">
                      Pending claim: {pendingClaim.name} →
                    </Link>
                  ) : (
                    <Link href="/claim" className="text-accent underline">
                      Claim directory profile &amp; request verification →
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[4px] border border-border bg-background p-6 space-y-3">
          <div className="font-mono text-[11px] font-semibold text-muted uppercase">
            RECOVERY &amp; PRIVACY CONTROLS
          </div>
          <p className="text-sm text-muted">
            Additional verified recovery emails:{" "}
            {additionalEmails.length > 0
              ? additionalEmails
                  .map((e) => `${e.email} (${e.verified ? "verified" : "pending"})`)
                  .join(", ")
              : "None added yet."}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="/api/profile/export"
              download="iiitl-alumni-data-export.json"
              className="rounded-[4px] border border-border bg-surface px-3.5 py-2 font-mono text-xs font-semibold uppercase hover:border-foreground"
            >
              Download My Data (JSON)
            </a>
            <Link
              href="/profile/edit#danger"
              className="rounded-[4px] border border-accent/40 bg-accent/10 px-3.5 py-2 font-mono text-xs font-semibold text-accent uppercase hover:bg-accent/20"
            >
              Manage Emails / Delete Account
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
