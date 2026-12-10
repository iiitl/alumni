import mongoose, { Schema, Model, Types } from "mongoose";
import { CURRENCIES, DONATION_STATUSES, type Currency, type DonationStatus } from "@/lib/donation-report";

/**
 * A donor's report of money they sent to the alumni fund's bank account, made
 * on the Give Back page. `pending` until an admin checks it against the
 * account statement (see lib/donation-report.ts).
 */
export interface IDonationReport {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  amount: number;
  currency: Currency;
  /** The day the donor sent the money, as YYYY-MM-DD. */
  transferDate: string;
  reference: string;
  batch?: string;
  note?: string;
  /** The signed-in member who sent the report, if any. */
  userId?: Types.ObjectId;
  status: DonationStatus;
  reviewedBy?: Types.ObjectId;
  reviewedByEmail?: string;
  reviewedAt?: Date;
  /** When the donor was told their gift arrived; set once, so it is never sent twice. */
  confirmationSentAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const DonationReportSchema = new Schema<IDonationReport>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCIES, default: "INR" },
    transferDate: { type: String, required: true },
    reference: { type: String, required: true, index: true },
    batch: String,
    note: String,
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    status: { type: String, enum: DONATION_STATUSES, default: "pending", index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedByEmail: String,
    reviewedAt: Date,
    confirmationSentAt: Date,
  },
  { collection: "donation_reports", timestamps: true }
);

const DonationReport: Model<IDonationReport> =
  mongoose.models.DonationReport ||
  mongoose.model<IDonationReport>("DonationReport", DonationReportSchema);

export default DonationReport;
