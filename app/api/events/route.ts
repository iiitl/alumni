import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import { getPublishedEvents } from "@/lib/events";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import EventModel, { type EventType } from "@/models/Event";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function GET() {
  const events = await getPublishedEvents();
  return NextResponse.json({ events });
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const canCreate =
      user.role === "admin" ||
      user.role === "owner" ||
      (user.memberRole === "faculty" && user.verificationStatus === "verified");

    if (!canCreate) {
      return NextResponse.json(
        { error: "Only administrators or verified faculty members can publish events." },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
    const date = typeof body.date === "string" ? body.date.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim().slice(0, 200) : "";
    const excerpt = typeof body.excerpt === "string" ? body.excerpt.trim().slice(0, 600) : "";
    const description =
      typeof body.description === "string" ? body.description.trim().slice(0, 4000) : undefined;
    const time = typeof body.time === "string" ? body.time.trim().slice(0, 60) : undefined;
    const city = typeof body.city === "string" ? body.city.trim().slice(0, 80) : undefined;
    const host = typeof body.host === "string" ? body.host.trim().slice(0, 160) : undefined;
    const rawType = body.type;
    const type: EventType =
      rawType === "Reunion" || rawType === "Webinar" || rawType === "Talk" || rawType === "Meetup"
        ? rawType
        : "Meetup";

    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !location || !excerpt) {
      return NextResponse.json(
        { error: "Title, YYYY-MM-DD date, location, and excerpt are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const baseSlug = slugify(title) || `event-${Date.now()}`;
    let slug = baseSlug;
    if (await EventModel.findOne({ slug }).select("_id").lean()) {
      slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    }

    const created = await EventModel.create({
      slug,
      title,
      date,
      time,
      location,
      city,
      type,
      excerpt,
      description,
      host: host ?? user.name ?? user.email,
      status: "published",
      createdBy: user.id,
    });

    if (user.role === "admin" || user.role === "owner") {
      await logAudit({
        req,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "CREATE_EVENT",
        targetType: "Event",
        targetId: created._id.toString(),
        diff: { slug: created.slug, title: created.title, date: created.date },
      });
    }

    return NextResponse.json(
      {
        success: true,
        event: { id: created._id.toString(), slug: created.slug, title: created.title },
      },
      { status: 201 }
    );
  },
  { key: "events:create", maxRequests: 20, window: "1 h" }
);
