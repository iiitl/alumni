import mongoose, { Schema, Model, Types } from "mongoose";

export type JobType = "Full-time" | "Internship" | "Research / Fellow" | "Founding Team";
export type JobLevel = "intern" | "mid" | "senior" | "founding";

export interface IJob {
  _id: Types.ObjectId;
  title: string;
  company: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  type: JobType;
  level: JobLevel;
  compensation?: string;
  experience?: string;
  skills: string[];
  description?: string;
  applyUrl?: string;
  directReferral: boolean;
  postedBy: Types.ObjectId;
  postedByLabel: string;
  status: "open" | "closed";
  createdAt?: Date;
  updatedAt?: Date;
}

const JobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    workMode: { type: String, enum: ["Remote", "Hybrid", "On-site"], default: "Hybrid" },
    type: {
      type: String,
      enum: ["Full-time", "Internship", "Research / Fellow", "Founding Team"],
      default: "Full-time",
    },
    level: {
      type: String,
      enum: ["intern", "mid", "senior", "founding"],
      default: "mid",
    },
    compensation: String,
    experience: String,
    skills: { type: [String], default: [] },
    description: String,
    applyUrl: String,
    directReferral: { type: Boolean, default: true },
    postedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    postedByLabel: { type: String, required: true },
    status: { type: String, enum: ["open", "closed"], default: "open", index: true },
  },
  { collection: "jobs", timestamps: true }
);

const JobModel: Model<IJob> =
  mongoose.models.Job || mongoose.model<IJob>("Job", JobSchema);

export default JobModel;
