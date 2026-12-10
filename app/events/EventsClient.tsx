"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicEventItem } from "@/lib/events";

const categoryTabs = [
  { label: "All" },
  { label: "Reunion" },
  { label: "Meetup" },
  { label: "Webinar" },
  { label: "Talk" },
] as const;

type CategoryTabLabel = (typeof categoryTabs)[number]["label"];

export default function EventsClient({ events }: { events: PublicEventItem[] }) {
  const [activeTab, setActiveTab] = useState<CategoryTabLabel>("All");

  const featuredEvent = events[0] ?? null;
  const filteredEvents = useMemo(() => {
    if (activeTab === "All") return events;
    return events.filter((ev) => ev.type === activeTab);
  }, [events, activeTab]);

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-[40px] px-6 pt-[32px] pb-[48px] lg:px-[48px]">
        <section className="flex flex-col gap-[24px]">
          <div className="flex flex-wrap items-center justify-between gap-y-[16px] border-b border-border pb-[17px]">
            <div className="flex items-center gap-[12px]">
              <span className="size-[8px] shrink-0 rounded-[12px] bg-accent" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                CHRONICLE &amp; CALENDAR · IIIT LUCKNOW
              </span>
            </div>
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
              TIMEZONE: IST (UTC+5:30)
            </span>
          </div>

          <div className="flex flex-col justify-between gap-[24px] pt-[8px] lg:flex-row lg:items-end">
            <div className="flex max-w-[768px] flex-col gap-[11px]">
              <h1 className="font-serif text-[44px] font-normal leading-[1.08] tracking-[-1.4px] text-foreground sm:text-[56px] sm:leading-[60.48px]">
                Events &amp; Gatherings
              </h1>
              <p className="max-w-[672px] text-[18px] font-normal leading-[29.25px] tracking-[-0.09px] text-muted">
                Reunions on campus, casual city chapters, research symposiums, and virtual
                firesides across batches.
              </p>
            </div>

            <Link
              href="/contact"
              className="inline-flex shrink-0 items-center gap-[10px] rounded-[4px] border border-border bg-background px-[21px] py-[11px] text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Image
                src="/figma/events/icon-plus.svg"
                alt=""
                width={18}
                height={18}
                className="size-[18px] shrink-0"
              />
              <span>Propose a City Meetup</span>
            </Link>
          </div>

          <nav aria-label="Event categories" className="flex items-center gap-2 overflow-x-auto border-b border-border pt-2">
            {categoryTabs.map((tab) => {
              const isActive = activeTab === tab.label;
              const count =
                tab.label === "All"
                  ? events.length
                  : events.filter((e) => e.type === tab.label).length;
              return (
                <button
                  key={tab.label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTab(tab.label)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-accent text-foreground"
                      : "border-transparent text-muted hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-xs text-muted">({count})</span>
                </button>
              );
            })}
          </nav>
        </section>

        {featuredEvent && activeTab === "All" && (
          <section className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-border bg-surface lg:grid-cols-12">
            <div className="relative min-h-[280px] border-b border-border bg-background lg:col-span-6 lg:border-r lg:border-b-0">
              <Image
                src="/figma/events/featured-campus.png"
                alt={featuredEvent.title}
                fill
                priority
                sizes="(min-width: 1024px) 592px, 100vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-[40px] lg:col-span-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] border border-accent/30 bg-background px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent uppercase">
                    {featuredEvent.type} · {featuredEvent.date}
                  </span>
                  <span className="font-mono text-[11px] text-brand uppercase">
                    {featuredEvent.rsvpCount} GOING
                  </span>
                </div>
                <h2 className="font-serif text-3xl font-normal text-foreground sm:text-4xl">
                  {featuredEvent.title}
                </h2>
                <p className="text-sm font-medium text-brand">
                  {featuredEvent.location}
                  {featuredEvent.time ? ` · ${featuredEvent.time}` : ""}
                </p>
                <p className="text-[15px] leading-relaxed text-muted">{featuredEvent.excerpt}</p>
              </div>

              <div className="mt-6 border-t border-border pt-6">
                <Link
                  href={`/events/${featuredEvent.slug}`}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
                >
                  <span>View Details &amp; RSVP →</span>
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className="divide-y divide-border rounded-[4px] border border-border bg-background">
          {filteredEvents.map((ev) => (
            <article
              key={ev.id}
              className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-accent uppercase">
                    {ev.type}
                  </span>
                  <time dateTime={ev.date} className="font-mono text-xs font-semibold text-foreground">
                    {ev.date}
                  </time>
                  {ev.time && <span className="font-mono text-xs text-muted">· {ev.time}</span>}
                </div>
                <h3 className="font-serif text-2xl font-medium text-foreground">
                  <Link href={`/events/${ev.slug}`} className="hover:text-accent">
                    {ev.title}
                  </Link>
                </h3>
                <p className="text-sm text-brand">{ev.location}</p>
                <p className="max-w-2xl text-sm text-muted">{ev.excerpt}</p>
                {ev.host && (
                  <p className="font-mono text-[11px] text-muted uppercase">HOST: {ev.host}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <span className="font-mono text-xs font-semibold text-brand uppercase">
                  {ev.rsvpCount} GOING
                </span>
                <Link
                  href={`/events/${ev.slug}`}
                  className="rounded-[4px] border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:border-foreground"
                >
                  RSVP &amp; Details →
                </Link>
              </div>
            </article>
          ))}

          {filteredEvents.length === 0 && (
            <div className="p-12 text-center">
              <p className="font-serif text-2xl text-foreground">No events scheduled yet.</p>
              <p className="mt-1 text-sm text-muted">
                Admins and verified faculty can publish events from their dashboards.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
