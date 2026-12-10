import { NextRequest, NextResponse, after } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, getOwnerEmail } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import {
  donationReportedAdminEmail,
  parseDonationReport,
  reportReceivedEmail,
} from "@/lib/donation-report";
import DonationReport from "@/models/DonationReport";
import User from "@/models/User";

/**
 * A donor reports a transfer to the alumni fund's account. Open to everyone,
 * signed in or not: parents, friends and companies give too.
 */
export const POST = withRateLimit(
  async (req: NextRequest) => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsed = parseDonationReport(body, new Date());
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const report = parsed.value;

    await connectDB();
    // One report per transfer. One marked not found may be sent again.
    const existing = await DonationReport.exists({
      reference: report.reference,
      status: { $in: ["pending", "confirmed"] },
    });
    if (existing) {
      return NextResponse.json(
        {
          error:
            "A transfer with this reference has already been reported. If something is wrong, please contact us.",
        },
        { status: 409 }
      );
    }

    const user = await getCurrentUser();
    const saved = await DonationReport.create({ ...report, userId: user?.id });

    const admins = await User.find({ role: "admin" }).select("email").lean();
    const recipients = new Set<string>(admins.map((a) => a.email).filter(Boolean));
    const ownerEmail = getOwnerEmail();
    if (ownerEmail) recipients.add(ownerEmail);

    const baseUrl = (process.env.AUTH_URL || req.nextUrl.origin).replace(/\/+$/, "");
    const adminEmail = donationReportedAdminEmail(report, `${baseUrl}/admin/donations`);
    const donorEmail = reportReceivedEmail(report);

    after(async () => {
      await sendEmail({ to: report.email, ...donorEmail });
      for (const to of recipients) {
        await sendEmail({ to, ...adminEmail });
      }
    });

    return NextResponse.json({ success: true, id: saved._id.toString() }, { status: 201 });
  },
  { key: "giving:report", maxRequests: 5, window: "15 m" }
);
