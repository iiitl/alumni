import mongoose, { Schema, Model, Types } from "mongoose";

export interface IContactMessage {
  _id: Types.ObjectId;
  name: string;
  email: string;
  subject?: string;
  message: string;
  category: "general" | "meetup_proposal" | "story_submission" | "account_help";
  status: "new" | "reviewed" | "resolved";
  userId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: String,
    message: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["general", "meetup_proposal", "story_submission", "account_help"],
      default: "general",
    },
    status: {
      type: String,
      enum: ["new", "reviewed", "resolved"],
      default: "new",
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "contact_messages", timestamps: true }
);

const ContactMessage: Model<IContactMessage> =
  mongoose.models.ContactMessage ||
  mongoose.model<IContactMessage>("ContactMessage", ContactMessageSchema);

export default ContactMessage;
