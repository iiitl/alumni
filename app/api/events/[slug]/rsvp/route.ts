import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { withRateLimit } from "@/lib/with-ratelimit";
import EventModel from "@/models/Event";
import EventRsvp from "@/models/EventRsvp";

export const POST = withRateLimit(
  async (_req: NextRequest, context: { params: Promise<{ slug: string }> }) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to RSVP for events." }, { status: 401 });
    }

    const { slug } = await context.params;
    await connectDB();

    const event = await EventModel.findOne({ slug, status: "published" }).lean();
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const existing = await EventRsvp.findOne({ eventId: event._id, userId: user.id });
    let nextStatus: "going" | "cancelled" = "going";

    if (existing) {
      nextStatus = existing.status === "going" ? "cancelled" : "going";
      existing.status = nextStatus;
      await existing.save();
    } else {
      await EventRsvp.create({
        eventId: event._id,
        eventSlug: event.slug,
        userId: user.id,
        status: "going",
      });
    }

    const rsvpCount = await EventRsvp.countDocuments({ eventId: event._id, status: "going" });

    return NextResponse.json({
      success: true,
      rsvped: nextStatus === "going",
      rsvpCount,
    });
  },
  { key: "events:rsvp", maxRequests: 30, window: "1 m" }
);
