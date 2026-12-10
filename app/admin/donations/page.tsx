import { getAdmin } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import DonationReport from "@/models/DonationReport";
import AdminDonationsClient, { type DonationRow } from "@/app/admin/donations/AdminDonationsClient";

export const metadata = { title: "Donations", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The page lists this many of the newest reports; the CSV has all of them. */
const LIMIT = 500;

export default async function AdminDonationsPage() {
  const admin = await getAdmin();
  if (!admin) return null;

  await connectDB();
  const docs = await DonationReport.find({}).sort({ createdAt: -1 }).limit(LIMIT).lean();

  const rows: DonationRow[] = docs.map((d) => ({
    id: d._id.toString(),
    name: d.name,
    email: d.email,
    phone: d.phone ?? null,
    amount: d.amount,
    currency: d.currency,
    transferDate: d.transferDate,
    reference: d.reference,
    batch: d.batch ?? null,
    note: d.note ?? null,
    status: d.status,
    reviewedByEmail: d.reviewedByEmail ?? null,
    reviewedAt: d.reviewedAt?.toISOString() ?? null,
    confirmationSentAt: d.confirmationSentAt?.toISOString() ?? null,
    createdAt: d.createdAt?.toISOString() ?? "",
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <span className="font-mono text-[11px] font-semibold text-accent uppercase">
          GIVE BACK · REPORTED TRANSFERS
        </span>
        <h1 className="mt-1 font-serif text-3xl font-normal">Donations</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Donors report transfers here from the Give Back page. A report is only their word until
          someone finds the money in the account statement. Download the CSV for the accounts
          office, then mark each report confirmed or not found. Confirming emails the donor once.
        </p>
      </div>

      <AdminDonationsClient initialRows={rows} truncated={docs.length === LIMIT} />
    </div>
  );
}
