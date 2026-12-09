"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EventItem } from "@/lib/data";

const categoryTabs = [
  { label: "Upcoming", count: "(14)" },
  { label: "Past Archive", count: "(48)" },
  { label: "Reunions", count: "(2)" },
  { label: "City Meetups", count: "(7)" },
  { label: "Webinars", count: "(5)" },
] as const;

type CategoryTabLabel = (typeof categoryTabs)[number]["label"];

type LedgerEventRow = {
  dayMonth: string;
  weekday: string;
  badge: string;
  badgeTone: "brand" | "accent" | "muted";
  category: CategoryTabLabel;
  title: string;
  location: string;
  time: string;
  icon: "pin" | "podium" | "video";
  description: string;
  host: string;
  statusTop: string;
  statusTopTone: "brand" | "muted";
  statusSub: string;
  ctaLabel: string;
  href: string;
};

const pastDispatches = [
  {
    badge: "BENGALURU",
    image: "/figma/events/dispatch-bengaluru.png",
    alt: "Annual Winter Mixer — South India Chapter",
    meta: "28 FEB 2026 · INDIRANAGAR, BENGALURU",
    title: "Annual Winter Mixer — South India Chapter",
    excerpt:
      "46 alumni from batches ’16–’24 gathered over coffee and technical roadmaps at 12th Main.",
  },
  {
    badge: "SAN FRANCISCO",
    image: "/figma/events/dispatch-sf.png",
    alt: "Founders & Researchers Panel at The Library",
    meta: "14 NOV 2025 · SAN FRANCISCO, CA",
    title: "Founders & Researchers Panel at The Library",
    excerpt:
      "Deep dive on transformer architectures, GPU clusters, and seed fundraising in the Bay Area.",
  },
  {
    badge: "CHAK GANJARIA",
    image: "/figma/events/dispatch-lucknow.png",
    alt: "Decennial Batch Dinner & Campus Stroll",
    meta: "20 DEC 2025 · CHAK GANJARIA, LUCKNOW",
    title: "Decennial Batch Dinner & Campus Stroll",
    excerpt:
      "Founding cohorts returning to the academic block for the first time since convocation.",
  },
];

const iconSrcByKind: Record<LedgerEventRow["icon"], string> = {
  pin: "/figma/events/icon-location-sm.svg",
  podium: "/figma/events/icon-podium-sm.svg",
  video: "/figma/events/icon-video-sm.svg",
};

const badgeColorByTone: Record<LedgerEventRow["badgeTone"], string> = {
  brand: "text-brand",
  accent: "text-accent",
  muted: "text-muted",
};

function MonthLedgerSection({
  monthLabel,
  countLabel,
  sectionCode,
  rows,
}: {
  monthLabel: string;
  countLabel: string;
  sectionCode: string;
  rows: LedgerEventRow[];
}) {
  if (rows.length === 0) return null;

  return (
    <div className="flex w-full flex-col items-start">
      {/* Month Ledger Heading */}
      <div className="flex w-full items-center justify-between gap-4 border-b border-foreground pb-[13px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          <span
            className="font-[family-name:var(--font-symbol)] text-[11px] font-bold leading-[13.2px] tracking-[0.55px] text-accent"
            aria-hidden="true"
          >
            ■
          </span>
          <span className="text-[11px] font-bold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
            {monthLabel}
          </span>
          <span
            className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted"
            aria-hidden="true"
          >
            ·
          </span>
          <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
            {countLabel}
          </span>
        </div>

        <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
          {sectionCode}
        </span>
      </div>

      {/* Ledger Table Rows */}
      <div className="w-full border-b border-border">
        {rows.map((row, idx) => (
          <article
            key={`${row.dayMonth}-${row.title}`}
            className={`-mx-[16px] flex flex-col justify-between gap-[24px] px-[16px] pb-[24px] lg:flex-row lg:items-center ${
              idx === 0 ? "pt-[24px]" : "border-t border-border pt-[25px]"
            }`}
          >
            <div className="flex min-w-0 flex-1 flex-col items-start gap-[20px] sm:flex-row sm:gap-[32px]">
              {/* Date Column */}
              <div className="flex w-[96px] shrink-0 flex-col items-start">
                <span className="text-[22.4px] font-bold leading-[22.4px] tracking-[-0.56px] text-foreground">
                  {row.dayMonth}
                </span>
                <span className="pt-[3px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  {row.weekday}
                </span>
                <div className="pt-[8px]">
                  <span
                    className={`inline-flex items-center rounded-[2px] border border-border bg-background px-[7px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${
                      badgeColorByTone[row.badgeTone]
                    }`}
                  >
                    {row.badge}
                  </span>
                </div>
              </div>

              {/* Content Column */}
              <div className="flex min-w-0 max-w-[672px] flex-1 flex-col items-start gap-[6px]">
                <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  {row.title}
                </h3>

                <div className="flex flex-wrap items-center gap-[8px]">
                  <div className="flex items-center gap-[4px]">
                    <Image
                      src={iconSrcByKind[row.icon]}
                      alt=""
                      width={15}
                      height={15}
                      className="size-[15px] shrink-0"
                    />
                    <span className="text-[13px] font-medium leading-[18.85px] tracking-[0.065px] text-brand">
                      {row.location}
                    </span>
                  </div>
                  <span
                    className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-foreground">
                    {row.time}
                  </span>
                </div>

                <p className="text-[15px] font-normal leading-[24.38px] text-muted">
                  {row.description}
                </p>

                <div className="flex items-center gap-[8px] pt-[4px]">
                  <span
                    className="size-[6px] shrink-0 rounded-[12px] bg-border"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                    {row.host}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Column */}
            <div className="flex shrink-0 items-center justify-between gap-[24px] lg:justify-end lg:pl-[16px]">
              <div className="flex flex-col items-start lg:items-end">
                <span
                  className={`text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${
                    row.statusTopTone === "brand" ? "text-brand" : "text-muted"
                  }`}
                >
                  {row.statusTop}
                </span>
                <span className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  {row.statusSub}
                </span>
              </div>

              <Link
                href={row.href}
                className="inline-flex shrink-0 items-center gap-[8px] rounded-[4px] border border-border bg-background px-[21px] py-[9px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>{row.ctaLabel}</span>
                <span
                  className="font-[family-name:var(--font-symbol)] text-accent"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function EventsClient({ events }: { events: EventItem[] }) {
  const [activeTab, setActiveTab] = useState<CategoryTabLabel>("Upcoming");

  const featuredEvent = events[0];
  const firesideEvent = events[1];
  const researchWebinarEvent = events[2];

  const maySchedule: LedgerEventRow[] = useMemo(
    () => [
      {
        dayMonth: "24 MAY",
        weekday: "SATURDAY",
        badge: firesideEvent.type.toUpperCase(),
        badgeTone: "brand",
        category: "City Meetups",
        title: firesideEvent.title,
        location: "Indiranagar, Bengaluru · Rooftop",
        time: "18:00 – 21:30 IST",
        icon: "pin",
        description:
          "Casual evening rooftop discussion on early-stage fundraising and zero-to-one engineering.",
        host: "HOSTED BY ROHAN VARMA (’17 CSE) & VARUN KHARE (’16 CSE)",
        statusTop: "38 GOING",
        statusTopTone: "brand",
        statusSub: "12 spots left",
        ctaLabel: "RSVP (38 Going)",
        href: `/events/${firesideEvent.slug}`,
      },
      {
        dayMonth: "16 MAY",
        weekday: "SATURDAY",
        badge: "BAY AREA",
        badgeTone: "accent",
        category: "City Meetups",
        title: "SF Bay Area Alumni Spring Mixer",
        location: "Mission District, San Francisco · In-person",
        time: "17:00 – 20:00 PDT",
        icon: "pin",
        description:
          "Drinks, food, and open networking for alumni across South Bay & SF. Hosted at a reserved patio courtyard.",
        host: "HOSTED BY MEERA IYER (’19 CSAI)",
        statusTop: "24 GOING",
        statusTopTone: "brand",
        statusSub: "PST Local Time",
        ctaLabel: "RSVP (24 Going)",
        href: `/events/${firesideEvent.slug}`,
      },
      {
        dayMonth: "08 MAY",
        weekday: "FRIDAY",
        badge: "CAMPUS TALK",
        badgeTone: "muted",
        category: "Webinars",
        title: "Systems Engineering at Scale: From IIITL to Tier-1 Infra",
        location: "Audi 2, Campus & Live-streamed",
        time: "15:30 IST",
        icon: "podium",
        description:
          "Technical lecture for pre-final and final year undergrads followed by an open engineering AMA.",
        host: "SPEAKER: SIDDHARTH RAO (’18 IT, PRINCIPAL ARCHITECT @ RAZORPAY)",
        statusTop: "HYBRID / ONLINE",
        statusTopTone: "muted",
        statusSub: "Public stream",
        ctaLabel: "Add to Calendar",
        href: `/events/${featuredEvent.slug}`,
      },
    ],
    [featuredEvent.slug, firesideEvent.slug, firesideEvent.title, firesideEvent.type]
  );

  const aprilSchedule: LedgerEventRow[] = useMemo(
    () => [
      {
        dayMonth: "27 APR",
        weekday: "MONDAY",
        badge: researchWebinarEvent.type.toUpperCase(),
        badgeTone: "brand",
        category: "Webinars",
        title: "Pursuing a Research Career After IIITL: PhD, Labs & Grants",
        location: "Online (Zoom / Meet)",
        time: "19:30 – 21:00 IST",
        icon: "video",
        description:
          "Alumni at ETH Zurich, Max Planck, and CMU share guidance on SOPs, fellowships, and lab applications.",
        host: "LED BY DR. AARAV MEHTA (’18 CSE, POSTDOC ETH ZURICH)",
        statusTop: "VIRTUAL ACCESS",
        statusTopTone: "muted",
        statusSub: "Recorded session",
        ctaLabel: "Register Free",
        href: `/events/${researchWebinarEvent.slug}`,
      },
      {
        dayMonth: "18 APR",
        weekday: "SATURDAY",
        badge: "DELHI NCR",
        badgeTone: "accent",
        category: "City Meetups",
        title: "Delhi NCR Spring Dinner & Catchup",
        location: "Cyber Hub, Gurugram · In-person",
        time: "19:30 – 23:00 IST",
        icon: "pin",
        description:
          "Informal dinner for all alumni based in Noida, Gurugram, and Delhi. Reserved dining room.",
        host: "ORGANIZED BY POOJA NAMBIAR (’20 ECE)",
        statusTop: "42 GOING",
        statusTopTone: "brand",
        statusSub: "8 seats left",
        ctaLabel: "RSVP (42 Going)",
        href: `/events/${firesideEvent.slug}`,
      },
    ],
    [firesideEvent.slug, researchWebinarEvent.slug, researchWebinarEvent.type]
  );

  const filteredMay = useMemo(() => {
    if (activeTab === "Upcoming") return maySchedule;
    if (activeTab === "City Meetups" || activeTab === "Webinars") {
      return maySchedule.filter((r) => r.category === activeTab);
    }
    return [];
  }, [activeTab, maySchedule]);

  const filteredApril = useMemo(() => {
    if (activeTab === "Upcoming") return aprilSchedule;
    if (activeTab === "City Meetups" || activeTab === "Webinars") {
      return aprilSchedule.filter((r) => r.category === activeTab);
    }
    return [];
  }, [activeTab, aprilSchedule]);

  const showFeaturedBanner =
    activeTab === "Upcoming" || activeTab === "Reunions";
  const showScheduleLedger =
    activeTab !== "Past Archive" &&
    (filteredMay.length > 0 || filteredApril.length > 0);

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-[40px] px-6 pt-[32px] pb-[48px] lg:px-[48px]">
        {/* SECTION 1: TOP ARCHIVAL BAR, HEADER & SUB-NAVIGATION */}
        <section className="flex flex-col gap-[24px]">
          <div className="flex flex-wrap items-center justify-between gap-y-[16px] border-b border-border pb-[17px]">
            <div className="flex items-center gap-[12px]">
              <span
                className="size-[8px] shrink-0 rounded-[12px] bg-accent"
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                CHRONICLE &amp; CALENDAR · VOL. 2026 / 03 · IIIT LUCKNOW
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-[16px]">
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                TIMEZONE: IST (UTC+5:30)
              </span>
              <span
                className="size-[4px] shrink-0 rounded-[12px] bg-border"
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                CAMPUS CODES: LKO · BLR · SF · DEL
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-[24px] pt-[8px] lg:flex-row lg:items-end">
            <div className="flex max-w-[768px] flex-col gap-[11.13px]">
              <h1 className="font-serif text-[44px] font-normal leading-[1.08] tracking-[-1.4px] text-foreground sm:text-[56px] sm:leading-[60.48px]">
                Events &amp; Gatherings
              </h1>
              <p className="max-w-[672px] text-[18px] font-normal leading-[29.25px] tracking-[-0.09px] text-muted">
                Reunions on campus, casual city chapters, research symposiums,
                and virtual firesides across batches ’15 through ’25.
              </p>
            </div>

            <div className="shrink-0">
              <Link
                href="/login"
                className="inline-flex items-center gap-[10px] rounded-[4px] border border-border bg-background px-[21px] py-[11px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Image
                  src="/figma/events/icon-plus.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="size-[18px] shrink-0"
                />
                <span>Host a City Meetup</span>
              </Link>
            </div>
          </div>

          {/* Nav - Event Categories */}
          <nav
            aria-label="Event categories"
            className="flex flex-wrap items-center justify-between gap-4 border-b border-border pt-[16px]"
          >
            <div className="flex items-center gap-[8px] overflow-x-auto">
              {categoryTabs.map((tab) => {
                const isActive = activeTab === tab.label;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(tab.label)}
                    className={`flex shrink-0 cursor-pointer items-center gap-[4px] whitespace-nowrap border-b-2 px-[16px] pt-[11.5px] pb-[13.69px] text-[14px] font-medium leading-[18.2px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isActive
                        ? "border-accent tracking-[-0.35px] text-foreground"
                        : "border-transparent tracking-[0.14px] text-muted hover:text-foreground"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-normal text-muted">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-[8px] pb-[8px]">
              <Image
                src="/figma/events/icon-chapters.svg"
                alt=""
                width={16}
                height={16}
                className="size-[16px] shrink-0"
              />
              <span className="whitespace-nowrap text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                SHOWING ALL CHAPTERS
              </span>
            </div>
          </nav>
        </section>

        {/* SECTION 2: FEATURED EVENT SPLIT BANNER */}
        {showFeaturedBanner && (
          <section className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-border bg-surface shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] lg:grid-cols-12">
            {/* Left Column: Editorial Campus Photo (6 cols) */}
            <div className="relative min-h-[320px] border-b border-border bg-background lg:col-span-6 lg:min-h-[469.72px] lg:border-r lg:border-b-0">
              <Image
                src="/figma/events/featured-campus.png"
                alt={featuredEvent.title}
                fill
                priority
                sizes="(min-width: 1024px) 592px, 100vw"
                className="object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(22,23,25,0.7)] via-[rgba(22,23,25,0.1)] to-transparent"
                aria-hidden="true"
              />
              <div className="absolute right-[16px] bottom-[16px] left-[16px] flex flex-wrap items-center justify-between gap-[8px]">
                <div className="flex items-center gap-[6px] rounded-[2px] bg-[rgba(22,23,25,0.8)] px-[10px] py-[4px] backdrop-blur-[4px]">
                  <Image
                    src="/figma/events/icon-pin-light.svg"
                    alt=""
                    width={14}
                    height={14}
                    className="h-[14px] w-[14.02px] shrink-0"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-background">
                    IIIT LUCKNOW CAMPUS · CHAK GANJARIA
                  </span>
                </div>
                <span className="rounded-[2px] bg-[rgba(22,23,25,0.6)] px-[8px] pt-[3px] pb-[4.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-background opacity-80">
                  PLATE NO. 26-LKO
                </span>
              </div>
            </div>

            {/* Right Column: Event Narrative & Action (6 cols) */}
            <div className="flex flex-col justify-between bg-surface p-6 sm:p-[48px] lg:col-span-6">
              <div className="flex flex-col items-start gap-[16px]">
                <div className="flex flex-wrap items-center gap-[8px]">
                  <span className="rounded-[2px] border border-accent/30 bg-background px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent">
                    FLAGSHIP REUNION · 19 DEC 2026
                  </span>
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    DECENNIAL CELEBRATION
                  </span>
                </div>

                <div className="flex flex-col gap-[8px] pt-[4px]">
                  <h2 className="font-serif text-[32px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
                    {featuredEvent.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-[8px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px]">
                    <Image
                      src="/figma/events/icon-pin-brand.svg"
                      alt=""
                      width={18}
                      height={18}
                      className="size-[18px] shrink-0"
                    />
                    <span className="text-brand">{featuredEvent.location}</span>
                    <span className="text-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-muted">In-person Gathering</span>
                  </div>
                </div>

                <p className="pt-[3.38px] text-[15px] font-normal leading-[24.38px] text-muted">
                  A three-day homecoming featuring lightning talks from alumni
                  founders, alumni vs. student sports leagues, campus expansion
                  tours, and the grand convocation lawn dinner.
                </p>

                <div className="flex items-center gap-[12px] pt-[8px]">
                  <span
                    className="size-[8px] shrink-0 rounded-[12px] bg-brand"
                    aria-hidden="true"
                  />
                  <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                    <strong className="font-bold">84 alumni</strong> registered
                    from 12 countries · 40 rooms blocked in guest house
                  </p>
                </div>
              </div>

              <div className="pt-[24px]">
                <div className="flex flex-col items-start gap-[16px] border-t border-border pt-[33px]">
                  <div className="flex flex-wrap items-center gap-[12px]">
                    <Link
                      href={`/events/${featuredEvent.slug}`}
                      className="inline-flex items-center gap-[8px] rounded-[4px] bg-accent px-[24px] py-[10px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span>Register to Attend</span>
                      <Image
                        src="/figma/events/icon-arrow-right-white.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="size-[16px] shrink-0"
                      />
                    </Link>
                    <Link
                      href={`/events/${featuredEvent.slug}`}
                      className="px-[8px] pt-[7.5px] pb-[7.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors hover:text-accent"
                    >
                      View Full Schedule &amp; Speakers →
                    </Link>
                  </div>

                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    REGISTRATION CLOSES 01 DEC
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: CHRONOLOGICAL EVENT LEDGER */}
        {showScheduleLedger && (
          <section className="flex flex-col gap-[48px] pt-[24px]">
            <MonthLedgerSection
              monthLabel="INDEX // MAY 2026"
              countLabel={
                activeTab === "Upcoming"
                  ? "4 GATHERINGS SCHEDULED"
                  : `${filteredMay.length} ${
                      filteredMay.length === 1 ? "GATHERING" : "GATHERINGS"
                    }`
              }
              sectionCode="SECTION 05-A"
              rows={filteredMay}
            />
            <MonthLedgerSection
              monthLabel="INDEX // APRIL 2026"
              countLabel={
                activeTab === "Upcoming"
                  ? "3 GATHERINGS SCHEDULED"
                  : `${filteredApril.length} ${
                      filteredApril.length === 1 ? "GATHERING" : "GATHERINGS"
                    }`
              }
              sectionCode="SECTION 04-B"
              rows={filteredApril}
            />
          </section>
        )}

        {/* SECTION 4: PAST EVENTS ARCHIVE STRIP */}
        <section className="flex flex-col gap-[32px] pt-[32px]">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-[17px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[5px]">
              <div className="flex items-center gap-[8px]">
                <span
                  className="font-[family-name:var(--font-symbol)] text-[11px] font-bold leading-[13.2px] tracking-[0.55px] text-accent"
                  aria-hidden="true"
                >
                  ●
                </span>
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent">
                  CHRONICLE DISPATCHES
                </span>
              </div>
              <h2 className="font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.75px] text-foreground">
                Dispatches from Past Gatherings
              </h2>
              <p className="text-[15px] font-normal leading-[23.25px] text-muted">
                Moments, notes, and photos preserved from previous alumni
                meetups across the globe.
              </p>
            </div>

            <Link
              href="/news"
              className="shrink-0 text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors hover:text-accent"
            >
              Browse full photographic archive (120+ photos) →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-[32px] md:grid-cols-3">
            {pastDispatches.map((card) => (
              <article
                key={card.title}
                className="flex flex-col overflow-hidden rounded-[4px] border border-border bg-background"
              >
                <div className="relative aspect-[4/3] w-full border-b border-border bg-surface">
                  <Image
                    src={card.image}
                    alt={card.alt}
                    fill
                    sizes="(min-width: 768px) 373px, 100vw"
                    className="object-cover"
                  />
                  <span className="absolute top-[12px] left-[12px] rounded-[2px] border border-border bg-background/90 px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground backdrop-blur-[4px]">
                    {card.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col px-[20px] pt-[19px] pb-[20px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    {card.meta}
                  </span>
                  <h3 className="pt-[10.29px] font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                    {card.title}
                  </h3>
                  <p className="pt-[10.68px] text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                    {card.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 5: HOST A MEETUP CALLOUT STRIP */}
        <section className="pt-[16px]">
          <div className="flex flex-col justify-between gap-[24px] rounded-[4px] border border-border bg-surface p-6 lg:flex-row lg:items-center lg:p-[33px]">
            <div className="flex max-w-[768px] items-start gap-[16px]">
              <div className="pt-[2px]">
                <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[2px] border border-border bg-background">
                  <Image
                    src="/figma/events/icon-chapter-stipend.svg"
                    alt=""
                    width={20}
                    height={20}
                    className="size-[20px] shrink-0"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-[5px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  ALUMNI GRANTS &amp; CHAPTER INITIATIVE
                </span>
                <p className="text-[15px] font-normal leading-[24.38px] text-foreground">
                  Planning to gather batchmates in your city? Axios provides
                  venue stipends, attendee rosters, and official RSVP tooling
                  for any alumni meetup of 5+ people.
                </p>
              </div>
            </div>

            <div className="shrink-0 border-t border-border pt-[20px] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-[25px]">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-[8px] rounded-[4px] border border-border bg-background px-[21px] pt-[10.5px] pb-[10.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>Submit Meetup Proposal</span>
                <span
                  className="font-[family-name:var(--font-symbol)] text-accent"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
