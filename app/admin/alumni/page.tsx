import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import Alumnus from "@/models/Alumnus";
import AdminAlumniClient, { type ReviewAlumnusRow } from "@/app/admin/alumni/AdminAlumniClient";

export const metadata = {
  title: "Alumni Review Queue",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminAlumniPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();
  const docs = await Alumnus.find({})
    .select(
      "name linkedinUrl batch branch degree role company city iiitlEducationFound verificationStatus source"
    )
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();

  const initialRecords: ReviewAlumnusRow[] = docs.map((d) => ({
    id: d._id.toString(),
    name: d.name,
    linkedinUrl: d.linkedinUrl ?? null,
    batch: typeof d.batch === "number" ? d.batch : null,
    branch: d.branch ?? null,
    degree: d.degree ?? null,
    role: d.role ?? null,
    company: d.company ?? null,
    city: d.city ?? null,
    iiitlEducationFound:
      typeof d.iiitlEducationFound === "boolean" ? d.iiitlEducationFound : null,
    verificationStatus: d.verificationStatus ?? "pending",
    source: d.source ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          PHASE 2 · DIRECTORY MODERATION
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal text-foreground">
          Alumni Review Queue
        </h1>
        <p className="mt-1 text-sm text-muted">
          Scraped records with an IIIT Lucknow education entry are approved automatically. Records
          where LinkedIn education did not match IIIT Lucknow are flagged and wait here for review
          before they appear in the public directory.
        </p>
      </div>

      <AdminAlumniClient initialRecords={initialRecords} />
    </div>
  );
}
