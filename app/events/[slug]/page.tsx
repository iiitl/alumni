import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { events } from "@/lib/data";
import EventDetailActions from "@/app/events/[slug]/EventDetailActions";

export function generateStaticParams() {
  return events.map((e) => ({ slug: e.slug }));
}

export default async function EventDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const event = events.find((e) => e.slug === slug);
  if (!event) notFound();

  return (
    <article>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <Link
            href="/events"
            className="text-sm font-medium text-brand hover:underline"
          >
            ← All events
          </Link>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand">
            {event.type}
          </div>
          <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            {event.title}
          </h1>
          <div className="mt-4 text-sm text-muted">
            {new Date(event.date).toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {event.location}
          </div>
        </div>
      </div>
      <Section className="py-12">
        <div className="mx-auto max-w-3xl">
          <p className="text-lg text-foreground/80">{event.excerpt}</p>
          <p className="mt-6 text-muted">
            Full event details, agenda, speakers, and RSVP form will be added
            here. This is a placeholder page generated from the events dataset.
          </p>
          <EventDetailActions
            title={event.title}
            date={event.date}
            location={event.location}
            excerpt={event.excerpt}
          />
        </div>
      </Section>
    </article>
  );
}
