import mongoose, { Schema, Model, Types } from "mongoose";

export type EventType = "Reunion" | "Webinar" | "Talk" | "Meetup";

export interface IEvent {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  date: string;
  time?: string;
  location: string;
  city?: string;
  type: EventType;
  excerpt: string;
  description?: string;
  host?: string;
  capacity?: number;
  status: "published" | "draft" | "archived";
  createdBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    time: String,
    location: { type: String, required: true, trim: true },
    city: String,
    type: {
      type: String,
      enum: ["Reunion", "Webinar", "Talk", "Meetup"],
      default: "Meetup",
    },
    excerpt: { type: String, required: true, trim: true },
    description: String,
    host: String,
    capacity: Number,
    status: {
      type: String,
      enum: ["published", "draft", "archived"],
      default: "published",
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "events", timestamps: true }
);

const EventModel: Model<IEvent> =
  mongoose.models.Event || mongoose.model<IEvent>("Event", EventSchema);

export default EventModel;
