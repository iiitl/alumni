import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { getEventBySlug } from "@/lib/events";
import { getCurrentUser } from "@/lib/rbac";
import { connectDB } from "@/lib/db";
import EventRsvp from "@/models/EventRsvp";
import EventDetailActions from "@/app/events/[slug]/EventDetailActions";

export const dynamic = "force-dynamic";

export default async function EventDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const [event, user] = await Promise.all([getEventBySlug(slug), getCurrentUser()]);
  if (!event) notFound();

  let initialRsvped = false;
  if (user) {
    await connectDB();
    const existing = await EventRsvp.findOne({
      eventId: event.id,
      userId: user.id,
      status: "going",
    })
      .select("_id")
      .lean();
    initialRsvped = Boolean(existing);
  }

  return (
    <article>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <Link href="/events" className="text-sm font-medium text-brand hover:underline">
            ← All events
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand">
              {event.type}
            </span>
            <span className="font-mono text-xs font-semibold text-accent uppercase">
              {event.rsvpCount} attending
            </span>
          </div>
          <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            {event.title}
          </h1>
          <div className="mt-4 text-sm text-muted">
            {new Date(`${event.date}T00:00:00Z`).toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}{" "}
            {event.time ? `· ${event.time} ` : ""}· {event.location}
          </div>
          {event.host && (
            <div className="mt-2 font-mono text-xs text-muted uppercase">
              Hosted by {event.host}
            </div>
          )}
        </div>
      </div>

      <Section className="py-12">
        <div className="mx-auto max-w-3xl">
          <p className="text-lg text-foreground/90">{event.excerpt}</p>
          {event.description && (
            <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-muted">
              {event.description}
            </p>
          )}

          <EventDetailActions
            slug={event.slug}
            title={event.title}
            date={event.date}
            location={event.location}
            excerpt={event.excerpt}
            initialRsvped={initialRsvped}
            initialCount={event.rsvpCount}
            isAuthenticated={Boolean(user)}
          />
        </div>
      </Section>
    </article>
  );
}
