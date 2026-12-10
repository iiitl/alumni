import mongoose, { Schema, Model, Types } from "mongoose";

export interface IMessageThread {
  _id: Types.ObjectId;
  participants: Types.ObjectId[];
  subject: string;
  contextType: "mentorship" | "referral" | "direct";
  contextId?: Types.ObjectId;
  lastMessageAt: Date;
  lastMessagePreview?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const MessageThreadSchema = new Schema<IMessageThread>(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true, index: true }],
    subject: { type: String, required: true, trim: true },
    contextType: {
      type: String,
      enum: ["mentorship", "referral", "direct"],
      default: "direct",
    },
    contextId: { type: Schema.Types.ObjectId },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastMessagePreview: String,
  },
  { collection: "message_threads", timestamps: true }
);

const MessageThread: Model<IMessageThread> =
  mongoose.models.MessageThread ||
  mongoose.model<IMessageThread>("MessageThread", MessageThreadSchema);

export default MessageThread;
