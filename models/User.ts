import mongoose, { Schema, Model, Types } from "mongoose";
import type { MemberRole, VerificationMethod } from "@/lib/iiitl-identity";

export type SystemRole = "user" | "admin" | "owner";
export type UserVerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export interface IAdditionalEmail {
  email: string;
  verified: boolean;
  addedAt: Date;
}

export interface IPrivacySettings {
  showEmailToMembers: boolean;
  showRollNumber: boolean;
  showLinkedIn: boolean;
  showCompany: boolean;
  showCity: boolean;
  openToMentorship: boolean;
}

export interface IUser {
  _id: Types.ObjectId;
  name?: string;
  email: string;
  image?: string;
  hashedPassword?: string;
  emailVerified?: Date | null;
  role: SystemRole;
  memberRole?: MemberRole;
  rollNumber?: string;
  joiningYear?: number;
  graduationYear?: number;
  branch?: string;
  degree?: string;
  department?: string;
  designation?: string;
  company?: string;
  city?: string;
  headline?: string;
  bio?: string;
  linkedinUrl?: string;
  skills?: string[];
  additionalEmails?: IAdditionalEmail[];
  privacy?: IPrivacySettings;
  /** When the member last changed each field LinkedIn also provides (see lib/profile-edits.ts). */
  profileEditedAt?: { headline?: Date; company?: Date; city?: Date };
  verificationStatus: UserVerificationStatus;
  verificationMethod: VerificationMethod;
  alumnusId?: Types.ObjectId | null;
  pendingClaimAlumnusId?: Types.ObjectId | null;
  verificationNote?: string;
  verificationRequestedAt?: Date | null;
  onboardingCompleted: boolean;
  blockedUsers?: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const AdditionalEmailSchema = new Schema<IAdditionalEmail>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    verified: { type: Boolean, default: false },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const PrivacySettingsSchema = new Schema<IPrivacySettings>(
  {
    showEmailToMembers: { type: Boolean, default: false },
    showRollNumber: { type: Boolean, default: false },
    showLinkedIn: { type: Boolean, default: true },
    showCompany: { type: Boolean, default: true },
    showCity: { type: Boolean, default: true },
    openToMentorship: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: String,
    hashedPassword: String,
    emailVerified: Date,
    role: {
      type: String,
      enum: ["user", "admin", "owner"],
      default: "user",
      index: true,
    },
    memberRole: {
      type: String,
      enum: ["student", "alumni", "faculty"],
      index: true,
    },
    rollNumber: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    joiningYear: Number,
    graduationYear: Number,
    branch: String,
    degree: String,
    department: String,
    designation: String,
    company: String,
    city: String,
    headline: String,
    bio: String,
    linkedinUrl: String,
    skills: [String],
    additionalEmails: [AdditionalEmailSchema],
    privacy: {
      type: PrivacySettingsSchema,
      default: () => ({}),
    },
    profileEditedAt: {
      headline: Date,
      company: Date,
      city: Date,
    },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
      index: true,
    },
    verificationMethod: {
      type: String,
      enum: ["email_roll", "roll_number", "admin_manual", "none"],
      default: "none",
    },
    alumnusId: {
      type: Schema.Types.ObjectId,
      ref: "Alumnus",
      default: null,
      index: true,
    },
    pendingClaimAlumnusId: {
      type: Schema.Types.ObjectId,
      ref: "Alumnus",
      default: null,
      index: true,
    },
    verificationNote: String,
    verificationRequestedAt: Date,
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    blockedUsers: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { collection: "users", timestamps: true }
);

// Refresh the model during Next.js dev HMR so schema additions are picked up without a restart.
if (process.env.NODE_ENV !== "production" && mongoose.models.User) {
  mongoose.deleteModel("User");
}

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
