import Link from "next/link";
import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Alumnus from "@/models/Alumnus";
import ContactMessage from "@/models/ContactMessage";
import UserReport from "@/models/UserReport";
import EventModel from "@/models/Event";
import GalleryAlbum from "@/models/GalleryAlbum";
import JobModel from "@/models/Job";
import AuditLog from "@/models/AuditLog";

export const metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();

  const [
    totalUsers,
    adminCount,
    pendingVerifications,
    pendingAlumni,
    approvedAlumni,
    flaggedEducationAlumni,
    openContacts,
    openReports,
    pendingGalleryPhotos,
    eventCount,
    jobCount,
    auditCount,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({
      $or: [{ verificationStatus: "pending" }, { pendingClaimAlumnusId: { $ne: null } }],
    }),
    Alumnus.countDocuments({ verificationStatus: "pending" }),
    Alumnus.countDocuments({ verificationStatus: { $in: ["approved", "claimed"] } }),
    Alumnus.countDocuments({ iiitlEducationFound: false, verificationStatus: "pending" }),
    ContactMessage.countDocuments({ status: "new" }).catch(() => 0),
    UserReport.countDocuments({ status: "open" }).catch(() => 0),
    GalleryAlbum.aggregate<{ total: number }>([
      { $unwind: "$photos" },
      { $match: { "photos.status": "pending" } },
      { $count: "total" },
    ])
      .then((res) => res[0]?.total ?? 0)
      .catch(() => 0),
    EventModel.countDocuments({}).catch(() => 0),
    JobModel.countDocuments({}).catch(() => 0),
    AuditLog.countDocuments({}).catch(() => 0),
  ]);

  const cards = [
    {
      label: "REGISTERED MEMBERS",
      value: totalUsers,
      sub: `${adminCount} DB admin(s) · ${pendingVerifications} pending verification`,
      href: "/admin/users",
    },
    {
      label: "ALUMNI REVIEW QUEUE",
      value: pendingAlumni,
      sub: `${approvedAlumni} listed · ${flaggedEducationAlumni} flagged IIITL mismatch`,
      href: "/admin/alumni",
    },
    {
      label: "EVENTS & JOBS",
      value: `${eventCount} / ${jobCount}`,
      sub: "Active database events and jobs",
      href: "/admin/events",
    },
    {
      label: "GALLERY MODERATION",
      value: pendingGalleryPhotos,
      sub: "Member photos pending verification",
      href: "/admin/gallery",
    },
    {
      label: "CONTACT INBOX",
      value: openContacts,
      sub: "Unread contact submissions",
      href: "/admin/contacts",
    },
    {
      label: "SAFETY REPORTS",
      value: openReports,
      sub: "Open block/report reviews",
      href: "/admin/reports",
    },
    {
      label: "AUDIT ENTRIES",
      value: auditCount,
      sub: "2-year retained administrative log",
      href: "/admin/audit",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          GOVERNANCE &amp; MODERATION
        </span>
        <h1 className="mt-1 font-serif text-4xl font-normal text-foreground">
          Administration Console
        </h1>
        <p className="mt-1 text-sm text-muted">
          {admin.role === "owner"
            ? "You are signed in as the Site Owner (configured via OWNER_EMAIL). You can create or delete admins, review alumni records, and audit every action."
            : "You are signed in as an Administrator. Manage member verifications, alumni directory approvals, events, and safety reports."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="flex flex-col justify-between rounded-[4px] border border-border bg-surface p-5 transition-colors hover:border-foreground"
          >
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.88px] text-muted uppercase">
                {card.label}
              </div>
              <div className="mt-2 font-serif text-3xl font-normal text-foreground">
                {card.value}
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">{card.sub}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
