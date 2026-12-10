import mongoose, { Schema, Model, Types } from "mongoose";

export type GalleryPhotoStatus = "pending" | "approved" | "rejected";

export interface IGalleryPhoto {
  _id: Types.ObjectId;
  url: string;
  caption?: string;
  uploadedBy?: Types.ObjectId;
  uploadedByName?: string;
  uploadedByEmail?: string;
  status: GalleryPhotoStatus;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt?: Date;
}

export interface IGalleryAlbum {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  description?: string;
  eventDate?: string;
  location?: string;
  coverUrl?: string;
  photos: IGalleryPhoto[];
  createdBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const GalleryPhotoSchema = new Schema<IGalleryPhoto>({
  url: { type: String, required: true },
  caption: String,
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  uploadedByName: String,
  uploadedByEmail: String,
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,
  createdAt: { type: Date, default: Date.now },
});

const GalleryAlbumSchema = new Schema<IGalleryAlbum>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: String,
    eventDate: String,
    location: String,
    coverUrl: String,
    photos: { type: [GalleryPhotoSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "gallery_albums", timestamps: true }
);

// Refresh model during Next.js dev HMR so photo moderation fields stay active.
if (process.env.NODE_ENV !== "production" && mongoose.models.GalleryAlbum) {
  mongoose.deleteModel("GalleryAlbum");
}

const GalleryAlbum: Model<IGalleryAlbum> =
  mongoose.models.GalleryAlbum ||
  mongoose.model<IGalleryAlbum>("GalleryAlbum", GalleryAlbumSchema);

export default GalleryAlbum;
