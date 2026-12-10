import mongoose, { Schema, Model, Types } from "mongoose";

export interface IUserReport {
  _id: Types.ObjectId;
  reporterId: Types.ObjectId;
  reportedUserId: Types.ObjectId;
  threadId?: Types.ObjectId;
  reason: string;
  details?: string;
  status: "open" | "reviewed" | "dismissed" | "action_taken";
  createdAt?: Date;
  updatedAt?: Date;
}

const UserReportSchema = new Schema<IUserReport>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    reportedUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    threadId: { type: Schema.Types.ObjectId, ref: "MessageThread" },
    reason: { type: String, required: true, trim: true },
    details: String,
    status: {
      type: String,
      enum: ["open", "reviewed", "dismissed", "action_taken"],
      default: "open",
      index: true,
    },
  },
  { collection: "user_reports", timestamps: true }
);

const UserReport: Model<IUserReport> =
  mongoose.models.UserReport || mongoose.model<IUserReport>("UserReport", UserReportSchema);

export default UserReport;
