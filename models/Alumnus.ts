import mongoose, { Schema, Model } from "mongoose";

/**
 * An alumni profile. The LinkedIn scraper (`scraper/`) creates and refreshes
 * these from the alumni spreadsheets; see scraper/README.md for each field.
 */
export interface IAlumnus {
  linkedinSlug?: string;
  linkedinUrl?: string;
  /** Public URL of the profile photo, copied to the site's R2 bucket. */
  photoUrl?: string | null;
  name: string;
  headline?: string;
  about?: string;
  location?: string;
  city?: string;
  role?: string;
  company?: string;
  batch?: number;
  degree?: string;
  program?: string;
  branch?: string;
  experience?: {
    title?: string;
    company?: string;
    employmentType?: string;
    startDate?: string;
    endDate?: string;
    current?: boolean;
    location?: string;
    workplaceType?: string;
    description?: string;
  }[];
  education?: {
    school?: string;
    degree?: string;
    fieldOfStudy?: string;
    startYear?: number;
    endYear?: number;
    grade?: string;
    isIiitl?: boolean;
  }[];
  skills?: string[];
  iiitlEducationFound?: boolean;
  verificationStatus: "pending" | "approved" | "claimed" | "rejected";
  /** Set when the scraper approved the profile itself (it had an IIITL education entry). */
  autoApprovedAt?: Date;
  source?: string;
  linkedinFetchedAt?: Date;
  /** LinkedIn's latest value of the fields a member can also edit, kept by the scraper. */
  linkedin?: { headline?: string | null; company?: string | null; city?: string | null };
  /** When the scraper first saw each of those values. */
  linkedinChangedAt?: { headline?: Date; company?: Date; city?: Date };
  createdAt?: Date;
  updatedAt?: Date;
}

const AlumnusSchema = new Schema<IAlumnus>(
  {
    // Matches the scraper's index on this field.
    linkedinSlug: { type: String, unique: true, sparse: true },
    linkedinUrl: String,
    photoUrl: String,
    name: { type: String, required: true },
    headline: String,
    about: String,
    location: String,
    city: String,
    role: String,
    company: String,
    batch: Number,
    degree: String,
    program: String,
    branch: String,
    experience: [
      {
        _id: false,
        title: String,
        company: String,
        employmentType: String,
        startDate: String,
        endDate: String,
        current: Boolean,
        location: String,
        workplaceType: String,
        description: String,
      },
    ],
    education: [
      {
        _id: false,
        school: String,
        degree: String,
        fieldOfStudy: String,
        startYear: Number,
        endYear: Number,
        grade: String,
        isIiitl: Boolean,
      },
    ],
    skills: [String],
    iiitlEducationFound: Boolean,
    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "claimed", "rejected"],
      default: "pending",
      index: true,
    },
    autoApprovedAt: Date,
    source: String,
    linkedinFetchedAt: Date,
    linkedin: { headline: String, company: String, city: String },
    linkedinChangedAt: { headline: Date, company: Date, city: Date },
  },
  { collection: "alumni", timestamps: true }
);

const Alumnus: Model<IAlumnus> =
  mongoose.models.Alumnus || mongoose.model<IAlumnus>("Alumnus", AlumnusSchema);

export default Alumnus;
