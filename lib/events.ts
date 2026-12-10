import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import EventModel, { type EventType } from "@/models/Event";
import EventRsvp from "@/models/EventRsvp";

export type PublicEventItem = {
  id: string;
  slug: string;
  title: string;
  date: string;
  time: string | null;
  location: string;
  city: string | null;
  type: EventType;
  excerpt: string;
  description: string | null;
  host: string | null;
  capacity: number | null;
  rsvpCount: number;
};

export async function getPublishedEvents(): Promise<PublicEventItem[]> {
  await connection();
  try {
    await connectDB();
    const docs = await EventModel.find({ status: "published" })
      .sort({ date: -1 })
      .lean();

    if (docs.length === 0) return [];

    const counts = await EventRsvp.aggregate<{ _id: string; count: number }>([
      { $match: { status: "going" } },
      { $group: { _id: "$eventSlug", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    return docs.map((d) => ({
      id: d._id.toString(),
      slug: d.slug,
      title: d.title,
      date: d.date,
      time: d.time ?? null,
      location: d.location,
      city: d.city ?? null,
      type: d.type,
      excerpt: d.excerpt,
      description: d.description ?? null,
      host: d.host ?? null,
      capacity: typeof d.capacity === "number" ? d.capacity : null,
      rsvpCount: countMap.get(d.slug) ?? 0,
    }));
  } catch (error) {
    console.error({ severity: "ERROR", event: "GET_EVENTS_FAILED", error });
    return [];
  }
}

export async function getEventBySlug(slug: string): Promise<PublicEventItem | null> {
  await connection();
  await connectDB();
  const doc = await EventModel.findOne({ slug, status: "published" }).lean();
  if (!doc) return null;

  const rsvpCount = await EventRsvp.countDocuments({ eventId: doc._id, status: "going" });
  return {
    id: doc._id.toString(),
    slug: doc.slug,
    title: doc.title,
    date: doc.date,
    time: doc.time ?? null,
    location: doc.location,
    city: doc.city ?? null,
    type: doc.type,
    excerpt: doc.excerpt,
    description: doc.description ?? null,
    host: doc.host ?? null,
    capacity: typeof doc.capacity === "number" ? doc.capacity : null,
    rsvpCount,
  };
}
