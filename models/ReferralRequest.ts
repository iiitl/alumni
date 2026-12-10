import mongoose, { Schema, Model, Types } from "mongoose";

export interface IReferralRequest {
  _id: Types.ObjectId;
  jobId: Types.ObjectId;
  applicantId: Types.ObjectId;
  posterId: Types.ObjectId;
  resumeUrl?: string;
  coverNote: string;
  status: "pending" | "referred" | "declined";
  createdAt?: Date;
  updatedAt?: Date;
}

const ReferralRequestSchema = new Schema<IReferralRequest>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    applicantId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    posterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resumeUrl: String,
    coverNote: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "referred", "declined"],
      default: "pending",
      index: true,
    },
  },
  { collection: "referral_requests", timestamps: true }
);

ReferralRequestSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });

const ReferralRequest: Model<IReferralRequest> =
  mongoose.models.ReferralRequest ||
  mongoose.model<IReferralRequest>("ReferralRequest", ReferralRequestSchema);

export default ReferralRequest;
