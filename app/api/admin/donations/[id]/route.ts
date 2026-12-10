import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { withRateLimit } from "@/lib/with-ratelimit";
import { sendEmail } from "@/lib/email";
import { logAudit } from "@/utils/auditLogger";
import { DONATION_STATUSES, donationConfirmedEmail, type DonationStatus } from "@/lib/donation-report";
import DonationReport from "@/models/DonationReport";

/**
 * Sets a donation report's status after an admin has checked the account
 * statement. The first time a report is confirmed, the donor is emailed.
 */
export const PATCH = withRateLimit(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const admin = await getAdmin();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
    }

    let body: { status?: unknown };
    try {
      body = (await req.json()) as { status?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }
    if (!(DONATION_STATUSES as readonly unknown[]).includes(body.status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const status = body.status as DonationStatus;

    await connectDB();
    const before = await DonationReport.findByIdAndUpdate(id, {
      $set: {
        status,
        reviewedBy: admin.id,
        reviewedByEmail: admin.email,
        reviewedAt: new Date(),
      },
    }).lean();
    if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Tell the donor once. Claiming the send first means two admins
    // confirming at the same moment can't both email them.
    let donorEmailed = false;
    if (status === "confirmed") {
      const claimed = await DonationReport.findOneAndUpdate(
        { _id: id, confirmationSentAt: { $exists: false } },
        { $set: { confirmationSentAt: new Date() } }
      ).lean();
      if (claimed) {
        donorEmailed = await sendEmail({ to: claimed.email, ...donationConfirmedEmail(claimed) });
        if (!donorEmailed) {
          // Not sent: let the next confirmation try again.
          await DonationReport.updateOne({ _id: id }, { $unset: { confirmationSentAt: "" } });
        }
      }
    }

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "UPDATE_DONATION_STATUS",
      targetType: "DonationReport",
      targetId: id,
      diff: { status: { from: before.status, to: status }, donorEmailed },
    });

    const current = await DonationReport.findById(id).select("confirmationSentAt").lean();
    return NextResponse.json({
      success: true,
      status,
      donorEmailed,
      confirmationSentAt: current?.confirmationSentAt?.toISOString() ?? null,
      reviewedByEmail: admin.email,
    });
  },
  { key: "admin:donations:patch", maxRequests: 30, window: "1 m" }
);
