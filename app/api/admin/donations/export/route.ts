import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import { toCsv } from "@/lib/csv";
import { DONATION_STATUS_LABELS, todayInIndia } from "@/lib/donation-report";
import DonationReport from "@/models/DonationReport";

/**
 * Every donation report as a CSV file, for the accounts office to tick off
 * against the bank statement.
 */
export const GET = withRateLimit(
  async (req: NextRequest) => {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await connectDB();
    const reports = await DonationReport.find({}).sort({ createdAt: -1 }).lean();

    const rows = [
      [
        "Reported at",
        "Status",
        "Name",
        "Email",
        "Phone",
        "Amount",
        "Currency",
        "Date sent",
        "Reference",
        "Batch",
        "Note",
        "Reviewed by",
        "Reviewed at",
      ],
      ...reports.map((r) => [
        r.createdAt?.toISOString(),
        DONATION_STATUS_LABELS[r.status],
        r.name,
        r.email,
        r.phone,
        r.amount,
        r.currency,
        r.transferDate,
        r.reference,
        r.batch,
        r.note,
        r.reviewedByEmail,
        r.reviewedAt?.toISOString(),
      ]),
    ];

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "EXPORT_DONATION_REPORTS",
      targetType: "DonationReport",
      targetId: "all",
      diff: { count: reports.length },
    });

    const filename = `donation-reports-${todayInIndia(new Date())}.csv`;
    return new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  },
  { key: "admin:donations:export", maxRequests: 10, window: "1 m" }
);
