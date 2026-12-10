import mongoose, { Schema, Model, Types } from "mongoose";

export interface IMentorshipRequest {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;
  mentorId: Types.ObjectId;
  topic: string;
  message: string;
  status: "pending" | "accepted" | "declined" | "completed";
  threadId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const MentorshipRequestSchema = new Schema<IMentorshipRequest>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mentorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    topic: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "completed"],
      default: "pending",
      index: true,
    },
    threadId: { type: Schema.Types.ObjectId, ref: "MessageThread" },
  },
  { collection: "mentorship_requests", timestamps: true }
);

const MentorshipRequest: Model<IMentorshipRequest> =
  mongoose.models.MentorshipRequest ||
  mongoose.model<IMentorshipRequest>("MentorshipRequest", MentorshipRequestSchema);

export default MentorshipRequest;
