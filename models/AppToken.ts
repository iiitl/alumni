import mongoose, { Schema, Model, Types } from "mongoose";

export type AppTokenPurpose = "password_reset" | "personal_email" | "alumnus_invite";

export interface IAppToken {
  _id: Types.ObjectId;
  tokenHash: string;
  purpose: AppTokenPurpose;
  userId?: Types.ObjectId;
  alumnusId?: Types.ObjectId;
  email: string;
  expiresAt: Date;
  createdAt: Date;
}

const AppTokenSchema = new Schema<IAppToken>(
  {
    tokenHash: { type: String, required: true, unique: true },
    purpose: {
      type: String,
      enum: ["password_reset", "personal_email", "alumnus_invite"],
      required: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    alumnusId: { type: Schema.Types.ObjectId, ref: "Alumnus" },
    email: { type: String, required: true, lowercase: true, trim: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "app_tokens" }
);

AppTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AppToken: Model<IAppToken> =
  mongoose.models.AppToken || mongoose.model<IAppToken>("AppToken", AppTokenSchema);

export default AppToken;
