import mongoose, { Schema, Model, Types } from "mongoose";

export interface IEventRsvp {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  eventSlug: string;
  userId: Types.ObjectId;
  status: "going" | "cancelled";
  note?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const EventRsvpSchema = new Schema<IEventRsvp>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    eventSlug: { type: String, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["going", "cancelled"], default: "going" },
    note: String,
  },
  { collection: "event_rsvps", timestamps: true }
);

EventRsvpSchema.index({ eventId: 1, userId: 1 }, { unique: true });

const EventRsvp: Model<IEventRsvp> =
  mongoose.models.EventRsvp || mongoose.model<IEventRsvp>("EventRsvp", EventRsvpSchema);

export default EventRsvp;
