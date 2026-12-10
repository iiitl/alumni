import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import UserReport from "@/models/UserReport";
import AdminReportsClient from "@/app/admin/reports/AdminReportsClient";

export const metadata = { title: "Safety Reports", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();
  const docs = await UserReport.find({})
    .sort({ createdAt: -1 })
    .populate("reporterId", "email")
    .populate("reportedUserId", "email")
    .limit(100)
    .lean();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold text-accent uppercase">
          PHASE 5 · BLOCK &amp; REPORT MODERATION
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal">Safety Reports</h1>
      </div>

      <AdminReportsClient
        initialReports={docs.map((d) => ({
          id: d._id.toString(),
          reporterEmail:
            (d.reporterId as unknown as { email?: string } | null)?.email ?? "Unknown",
          reportedEmail:
            (d.reportedUserId as unknown as { email?: string } | null)?.email ?? "Unknown",
          reason: d.reason,
          details: d.details ?? null,
          status: d.status,
        }))}
      />
    </div>
  );
}
