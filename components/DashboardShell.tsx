import Link from "next/link";
import type { SessionUserRecord } from "@/lib/rbac";

export function DashboardShell({
  user,
  title,
  subtitle,
  children,
}: {
  user: SessionUserRecord;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const isAdminOrOwner = user.role === "admin" || user.role === "owner";

  return (
    <div className="bg-background text-foreground">
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-6 py-8 lg:px-[48px]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-serif text-3xl font-normal text-foreground sm:text-4xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-muted">{subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user.memberRole === "faculty" && user.verificationStatus !== "verified" && (
                <Link
                  href="/dashboard/faculty#faculty-verification"
                  className="rounded-[4px] bg-accent px-3.5 py-2 font-mono text-xs font-semibold text-white uppercase hover:opacity-90"
                >
                  {user.verificationStatus === "pending"
                    ? "Verification Pending"
                    : "Request Admin Verification"}
                </Link>
              )}
              {user.memberRole !== "faculty" &&
                (user.verificationStatus !== "verified" || !user.alumnusId) && (
                  <Link
                    href="/claim"
                    className="rounded-[4px] bg-accent px-3.5 py-2 font-mono text-xs font-semibold text-white uppercase hover:opacity-90"
                  >
                    {user.pendingClaimAlumnusId
                      ? "Claim Pending Review"
                      : user.verificationStatus === "verified"
                        ? "Claim Directory Profile"
                        : "Claim Profile & Request Verification"}
                  </Link>
                )}
              <Link
                href="/profile"
                className="rounded-[4px] border border-border bg-background px-3.5 py-2 font-mono text-xs font-semibold text-foreground uppercase hover:border-foreground"
              >
                Profile &amp; Privacy
              </Link>
              <Link
                href="/messages"
                className="rounded-[4px] border border-border bg-background px-3.5 py-2 font-mono text-xs font-semibold text-foreground uppercase hover:border-foreground"
              >
                Messages
              </Link>
              {isAdminOrOwner && (
                <Link
                  href="/admin"
                  className="rounded-[4px] border border-accent/40 bg-accent/10 px-3.5 py-2 font-mono text-xs font-semibold text-accent uppercase hover:bg-accent/20"
                >
                  Admin Console →
                </Link>
              )}
            </div>
          </div>

          {isAdminOrOwner && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs">
              <span className="font-mono text-[11px] font-semibold text-muted uppercase">
                Switch Dashboard View:
              </span>
              {(["student", "alumni", "faculty"] as const).map((r) => (
                <Link
                  key={r}
                  href={`/dashboard/${r}`}
                  className="rounded-[2px] border border-border bg-background px-2.5 py-1 font-mono text-[11px] uppercase hover:border-foreground"
                >
                  {r}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-6 py-8 lg:px-[48px]">{children}</div>
    </div>
  );
}
