import mongoose, { Schema, Model, Types } from "mongoose";

export interface IGalleryMedia {
  _id: Types.ObjectId;
  data: Buffer;
  contentType: string;
  uploadedBy?: Types.ObjectId;
  createdAt?: Date;
}

const GalleryMediaSchema = new Schema<IGalleryMedia>(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "gallery_media", timestamps: true }
);

const GalleryMedia: Model<IGalleryMedia> =
  mongoose.models.GalleryMedia ||
  mongoose.model<IGalleryMedia>("GalleryMedia", GalleryMediaSchema);

export default GalleryMedia;
