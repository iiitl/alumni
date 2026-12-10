import Link from "next/link";
import { getAdmin } from "@/lib/admin";
import { redirect } from "next/navigation";

const ADMIN_TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users & Admins" },
  { href: "/admin/alumni", label: "Alumni Queue" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/giving", label: "Give Back" },
  { href: "/admin/donations", label: "Donations" },
  { href: "/admin/contacts", label: "Contact Inbox" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit", label: "Audit Logs" },
] as const;

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdmin();
  if (!admin) {
    redirect("/dashboard");
  }

  return (
    <div className="bg-background text-foreground">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-6 py-4 lg:px-[48px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-[2px] border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent uppercase">
                {admin.role === "owner" ? "SITE OWNER" : "ADMIN"}
              </span>
              <span className="font-mono text-xs text-muted">{admin.email}</span>
            </div>
            <Link
              href="/dashboard"
              className="font-mono text-xs font-semibold text-brand uppercase hover:underline"
            >
              ← Back to Member Dashboard
            </Link>
          </div>

          <nav aria-label="Admin sections" className="mt-4 flex flex-wrap gap-2">
            {ADMIN_TABS.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className="rounded-[2px] border border-border bg-background px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.55px] text-foreground uppercase transition-colors hover:border-foreground"
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-6 py-8 lg:px-[48px]">{children}</div>
    </div>
  );
}
