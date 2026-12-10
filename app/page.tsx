import Link from "next/link";
import Image from "next/image";
import { getPublishedEvents } from "@/lib/events";
import { getAllNews } from "@/lib/news";
import { getSpotlightAlumni } from "@/lib/alumni";
import { cohortLabel } from "@/lib/alumni-display";
import { AlumnusPhoto } from "@/components/AlumnusPhoto";

const indexArchiveRows = [
  {
    num: "01",
    title: "Alumni Directory",
    subtitle: "Find alumni by batch, branch, company and city",
    href: "/directory",
  },
  {
    num: "02",
    title: "Events & Reunions",
    subtitle: "City chapters, hackathons & campus meetups",
    href: "/events",
  },
  {
    num: "03",
    title: "Alumni Jobs Board",
    subtitle: "Direct referrals & founder hiring lines",
    href: "/jobs",
  },
  {
    num: "04",
    title: "Campus Dispatches",
    subtitle: "Research, funding & student initiatives",
    href: "/news",
  },
];

const missionPillars = [
  {
    num: "01",
    label: "CONGREGATION",
    title: "Connect Across Cohorts",
    body: "Bridging the gap between the founding 2015 batch and newly minted graduates in one shared directory.",
  },
  {
    num: "02",
    label: "CAREERS",
    title: "Hire & Get Hired",
    body: "High-trust referrals and direct founder introductions to top tech and research institutions globally.",
  },
  {
    num: "03",
    label: "COLLABORATION",
    title: "Contribute & Mentor",
    body: "Direct mentorship for Axios hackathons, open-source cohorts, and student project reviews.",
  },
  {
    num: "04",
    label: "RECOGNITION",
    title: "Celebrate Achievements",
    body: "Documenting breakthrough papers, startup exits, and transformative career transitions.",
  },
];

const spotlightAccents = ["text-accent", "text-brand"];

const eventStyles = [
  {
    rowClass: "bg-surface-30 border-l-4 border-accent pl-[36px] pr-[32px] py-[32px]",
    tagClass: "text-accent",
    iconSrc: "/figma/icon-pin-terracotta.svg",
    ctaLabel: "RSVP",
    ctaClass: "font-semibold text-accent",
  },
  {
    rowClass: "border-t border-border px-[32px] pt-[33px] pb-[32px]",
    tagClass: "text-brand",
    iconSrc: "/figma/icon-pin-teal.svg",
    ctaLabel: "Register",
    ctaClass: "font-medium text-foreground",
  },
  {
    rowClass: "border-t border-border px-[32px] pt-[33px] pb-[32px]",
    tagClass: "text-muted",
    iconSrc: "/figma/icon-video.svg",
    ctaLabel: "Add to Calendar",
    ctaClass: "font-medium text-foreground",
  },
];

function formatLedgerDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`)
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
    .toUpperCase();
}

function formatLongDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`)
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    })
    .toUpperCase();
}

export default async function HomePage() {
  const [spotlight, events, news] = await Promise.all([
    getSpotlightAlumni(),
    getPublishedEvents(),
    getAllNews(),
  ]);
  const leadNews = news[0];
  const secondaryNews = news.slice(1, 3);

  return (
    <div className="bg-background text-foreground">
      {/* SECTION 1: ASYMMETRIC EDITORIAL HERO */}
      <section className="border-b border-border bg-background px-6 pt-[64px] pb-[65px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px]">
          <div className="grid grid-cols-1 items-stretch gap-[48px] lg:grid-cols-12">
            {/* Left Column: Editorial Statement (7 cols) */}
            <div className="flex flex-col justify-between lg:col-span-7 lg:h-full">
              <div className="flex flex-col gap-[22.8px] pb-[32px]">
                <div className="flex items-center gap-[8px]">
                  <span
                    className="size-[6px] shrink-0 rounded-[12px] bg-accent"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-muted">
                    COMMUNITY PROJECT BY AXIOS · IIIT LUCKNOW
                  </span>
                </div>

                <h1 className="font-serif text-[40px] font-normal leading-[1.1] tracking-[-1.12px] text-foreground sm:text-[56px] sm:leading-[61.6px]">
                  A home for IIIT Lucknow
                  <br className="hidden sm:inline" /> alumni and students.
                </h1>

                <p className="max-w-[576px] text-[18px] font-normal leading-[29.25px] tracking-[-0.09px] text-muted">
                  A community-built platform to reconnect with batchmates, track
                  alumni trajectories across the globe, discover insider
                  opportunities, and support campus initiatives.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-[24px] pt-[8px]">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-[4px] bg-accent px-[24px] pt-[11.5px] pb-[11.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90"
                >
                  Join the network
                </Link>
                <Link
                  href="/directory"
                  className="inline-flex items-center border-b border-foreground pb-[3px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Browse directory →
                </Link>
              </div>

              <div className="pt-[48px]">
                <div className="flex flex-wrap items-center gap-x-[24px] gap-y-[12px] border-t border-border-80 pt-[25px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    CHAK GANJARIA CAMPUS
                  </span>
                  <span className="h-[8px] w-px bg-border" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    FOUNDED 2015
                  </span>
                  <span className="h-[8px] w-px bg-border" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    ACADEMIC LEDGER NO. 11
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Archival Index Ledger (5 cols) */}
            <div className="overflow-hidden rounded-[4px] border border-border bg-background lg:col-span-5">
              <div className="flex items-center justify-between border-b border-border bg-surface px-[20px] pt-[14px] pb-[15px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-foreground">
                  INDEX ARCHIVE · VOL. 2026
                </span>
                <span className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                  IIITL / AXIOS
                </span>
              </div>

              <div>
                {indexArchiveRows.map((row, idx) => (
                  <Link
                    key={row.num}
                    href={row.href}
                    className={`group flex items-start gap-[16px] px-[20px] transition-colors hover:bg-surface-30 ${
                      idx === 0
                        ? "py-[20px]"
                        : "border-t border-border pt-[21px] pb-[20px]"
                    }`}
                  >
                    <span className="pt-px text-[11px] font-bold leading-[13.2px] tracking-[0.55px] text-accent">
                      {row.num}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-[12px]">
                        <h3 className="font-serif text-[22px] font-medium leading-[27.5px] text-foreground transition-colors group-hover:text-accent">
                          {row.title}
                        </h3>
                        <Image
                          src="/figma/icon-arrow-up-right.svg"
                          alt=""
                          width={18}
                          height={18}
                          className="size-[18px] shrink-0"
                        />
                      </div>
                      <p className="mt-[3px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                        {row.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-[12px] border-t border-border bg-surface-50 px-[20px] pt-[13px] pb-[12px]">
                <div className="flex items-center gap-[8px]">
                  <span
                    className="size-[8px] shrink-0 rounded-[12px] bg-status-active"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-foreground">
                    Status: Early release — contributors welcome
                  </span>
                </div>
                <Link
                  href="/contact"
                  className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent hover:underline"
                >
                  CONTRIBUTE →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: MISSION STRIP (HORIZONTAL EDITORIAL COLUMNS) */}
      <section className="border-b border-border bg-background px-6 pt-[64px] pb-[65px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px]">
          <div className="grid grid-cols-1 items-start gap-[48px] lg:grid-cols-12">
            {/* Left 30% (4 cols) */}
            <div className="lg:col-span-4 lg:pr-[24px]">
              <div className="mb-[12px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-accent">
                OUR MISSION
              </div>
              <h2 className="font-serif text-[34px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
                A lifelong network of builders, scholars, and leaders.
              </h2>
              <p className="mt-[15.375px] text-[15px] font-normal leading-[23.25px] text-muted">
                Established to sustain the intellectual momentum of IIIT Lucknow
                beyond convocation. Owned, curated, and sustained by the alumni
                body.
              </p>
            </div>

            {/* Right 70% (8 cols): 2x2 Connected Grid */}
            <div className="overflow-hidden rounded-[4px] border border-border bg-background lg:col-span-8">
              <div className="grid grid-cols-1 sm:grid-cols-2">
                {missionPillars.map((pillar, idx) => {
                  const isLeftCol = idx % 2 === 0;
                  const isSecondRow = idx >= 2;
                  return (
                    <div
                      key={pillar.num}
                      className={`flex flex-col gap-[8px] p-[32px] ${
                        isLeftCol ? "sm:border-r sm:border-border" : ""
                      } ${
                        isSecondRow
                          ? "border-t border-border"
                          : idx === 1
                            ? "border-t border-border sm:border-t-0"
                            : ""
                      }`}
                    >
                      <div className="flex items-center gap-[8px]">
                        <span className="text-[11px] font-bold leading-[13.2px] tracking-[0.88px] text-accent">
                          {pillar.num}
                        </span>
                        <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                          {pillar.label}
                        </span>
                      </div>
                      <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                        {pillar.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: UPCOMING EVENTS (CALENDAR LEDGER LAYOUT) */}
      <section className="border-b border-border bg-background pt-[64px] pb-[65px]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-[24px] px-6 lg:px-[48px]">
          <div className="flex items-end justify-between gap-[24px] border-b border-border pt-[6px] pb-[17px]">
            <div className="flex flex-col gap-[8px]">
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-muted">
                ALMANAC · 2026 CALENDAR
              </span>
              <h2 className="font-serif text-[34px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
                Events on the calendar
              </h2>
            </div>

            <Link
              href="/events"
              className="inline-flex shrink-0 items-center gap-[4px] pb-[4px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:text-accent"
            >
              <span>View all events</span>
              <span className="font-[family-name:var(--font-symbol)]">→</span>
            </Link>
          </div>

          <div className="overflow-hidden rounded-[4px] border border-border bg-background">
            {events.length === 0 ? (
              <div className="px-[32px] py-[40px] text-center">
                <p className="font-serif text-[22px] text-foreground">
                  No upcoming events scheduled yet.
                </p>
                <p className="mt-2 text-sm text-muted">
                  Check the{" "}
                  <Link href="/events" className="text-accent underline">
                    events calendar
                  </Link>{" "}
                  or propose a regional meetup via{" "}
                  <Link href="/contact" className="text-accent underline">
                    the secretariat
                  </Link>
                  .
                </p>
              </div>
            ) : (
              events.slice(0, 3).map((e, idx) => {
                const style = eventStyles[idx] ?? eventStyles[1];
                return (
                  <Link
                    key={e.slug}
                    href={`/events/${e.slug}`}
                    className={`group block transition-colors hover:bg-surface-30 ${style.rowClass}`}
                  >
                    <div className="grid grid-cols-1 items-center gap-[24px] md:grid-cols-12">
                      {/* Date & Tag (3 cols) */}
                      <div className="flex flex-col items-start gap-[8px] md:col-span-3">
                        <span
                          className={`inline-flex rounded-[2px] border border-border bg-surface px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${style.tagClass}`}
                        >
                          {e.type}
                        </span>
                        <time
                          dateTime={e.date}
                          className="text-[14px] font-semibold leading-[18.2px] tracking-[0.35px] text-foreground"
                        >
                          {formatLedgerDate(e.date)}
                        </time>
                      </div>

                      {/* Main Details (7 cols) */}
                      <div className="flex flex-col gap-[4px] md:col-span-7">
                        <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground transition-colors group-hover:text-accent">
                          {e.title}
                        </h3>
                        <div className="flex items-center gap-[8px]">
                          <Image
                            src={style.iconSrc}
                            alt=""
                            width={16}
                            height={16}
                            className="size-[16px] shrink-0"
                          />
                          <span className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                            {e.location}
                          </span>
                        </div>
                        <p className="max-w-[672px] pt-[4px] text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                          {e.excerpt}
                        </p>
                      </div>

                      {/* Action Link (2 cols) */}
                      <div className="flex items-center md:col-span-2 md:justify-end">
                        <span
                          className={`inline-flex items-center gap-[4px] text-[14px] leading-[18.2px] tracking-[0.14px] ${style.ctaClass}`}
                        >
                          <span>{style.ctaLabel}</span>
                          <span className="font-[family-name:var(--font-symbol)]">
                            →
                          </span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: ALUMNI SPOTLIGHT (ASYMMETRIC PORTRAIT STRIP) */}
      {spotlight.length > 0 && (
        <section className="border-b border-border bg-background pt-[64px] pb-[65px]">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-[32px] px-6 lg:px-[48px]">
            <div className="flex flex-col justify-between gap-[24px] border-b border-border pt-[6px] pb-[17px] lg:flex-row lg:items-end">
              <div className="flex flex-col gap-[8px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-accent">
                  COHORT IN FOCUS
                </span>
                <h2 className="font-serif text-[34px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
                  Alumni doing remarkable work
                </h2>
              </div>

              <p className="max-w-[448px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                A glimpse into where IIIT Lucknow graduates build today, drawn
                from the alumni directory.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-[24px] sm:grid-cols-2 lg:grid-cols-4">
              {spotlight.map((a, idx) => {
                const cohort = cohortLabel(a);
                return (
                  <article
                    key={a.id}
                    className="flex flex-col overflow-hidden rounded-[4px] border border-border bg-background"
                  >
                    <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-surface">
                      <AlumnusPhoto
                        name={a.name}
                        photoUrl={a.photoUrl}
                        initialsClassName="font-serif text-[72px] font-normal leading-none tracking-[-1px] text-muted"
                      />
                      {cohort && (
                        <div className="absolute top-[12px] left-[12px] rounded-[2px] border border-border bg-background-95 px-[9px] pt-[9px] pb-[7px]">
                          <span className="block text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-foreground">
                            {cohort}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between border-t border-border px-[20px] pt-[21px] pb-[20px]">
                      <div className="flex flex-col gap-px">
                        <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                          {a.name}
                        </h3>
                        <p
                          className={`pb-[0.84px] text-[13px] font-medium leading-[18.85px] tracking-[0.065px] ${
                            spotlightAccents[idx % spotlightAccents.length]
                          }`}
                        >
                          {a.role} · {a.company}
                        </p>
                        {a.headline && (
                          <p className="line-clamp-3 pt-[10.44px] text-[13px] font-normal leading-[17.88px] tracking-[0.065px] text-muted">
                            {a.headline}
                          </p>
                        )}
                      </div>

                      <div className="pt-[16px]">
                        <Link
                          href="/directory"
                          className="group flex items-center justify-between border-t border-border-60 pt-[17px]"
                        >
                          <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted transition-colors group-hover:text-foreground">
                            {a.city ?? "Alumni directory"}
                          </span>
                          <Image
                            src="/figma/icon-arrow-sm.svg"
                            alt=""
                            width={16}
                            height={16}
                            className="size-[16px] shrink-0"
                          />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: FROM THE DESK (NEWSPAPER-STYLE NEWS) */}
      <section className="border-b border-border bg-background pt-[64px] pb-[65px]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-[32px] px-6 lg:px-[48px]">
          <div className="flex flex-col gap-[8px] border-b border-border pt-[6px] pb-[17px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-muted">
              CAMPUS DISPATCHES &amp; ALUMNI NEWS
            </span>
            <h2 className="font-serif text-[34px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
              From the Desk
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-[48px] lg:grid-cols-12">
            {/* Left Column (7 cols): Lead Story */}
            {leadNews && (
              <article className="flex flex-col justify-between lg:col-span-7">
                <div className="flex flex-col gap-[11.1px] pb-[24px]">
                  <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border border-border bg-surface">
                    <Image
                      src="/figma/news-lead.png"
                      alt={leadNews.title}
                      fill
                      priority
                      sizes="(min-width: 1024px) 671px, 100vw"
                      className="object-cover"
                    />
                    <div className="absolute right-[12px] bottom-[12px] bg-background-90 px-[8px] pt-px pb-[2.19px]">
                      <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                        AXIOS ARCHIVES · MARCH 2026
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-[8px] pt-[12.91px]">
                    <time
                      dateTime={leadNews.date}
                      className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent"
                    >
                      {formatLongDate(leadNews.date)}
                    </time>
                    <span className="text-[12px] leading-[16px] text-muted">
                      ·
                    </span>
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                      {leadNews.category}
                    </span>
                    <span className="text-[12px] leading-[16px] text-muted">
                      ·
                    </span>
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-brand">
                      STUDENT ENDOWMENT
                    </span>
                  </div>

                  <h3 className="font-serif text-[26px] font-normal leading-[1.3] tracking-[-0.3px] text-foreground sm:text-[30px] sm:leading-[41.25px]">
                    {leadNews.title}
                  </h3>

                  <p className="pt-[0.9px] text-[15px] font-normal leading-[24.38px] text-muted">
                    {leadNews.excerpt}
                  </p>
                </div>

                <div className="pt-[2.5px]">
                  <Link
                    href={`/news/${leadNews.slug}`}
                    className="inline-flex items-center gap-[4px] border-b border-foreground pb-[3px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    <span>Read dispatch</span>
                    <span className="font-[family-name:var(--font-symbol)]">
                      →
                    </span>
                  </Link>
                </div>
              </article>
            )}

            {/* Right Column (5 cols): Stacked Stories */}
            <div className="flex flex-col justify-between gap-[32px] lg:col-span-5 lg:border-l lg:border-border lg:pl-[41px]">
              <div>
                {secondaryNews.map((n, idx) => {
                  const isFirst = idx === 0;
                  return (
                    <article
                      key={n.slug}
                      className={`flex flex-col gap-[8px] ${
                        isFirst
                          ? "pb-[34.5px]"
                          : "border-t border-border pt-[33px] pb-[2.5px]"
                      }`}
                    >
                      <div className="flex items-center gap-[8px]">
                        <time
                          dateTime={n.date}
                          className={`text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${
                            isFirst ? "text-accent" : "text-brand"
                          }`}
                        >
                          {formatLongDate(n.date)}
                        </time>
                        <span className="text-[12px] leading-[16px] text-muted">
                          ·
                        </span>
                        <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                          {n.category}
                        </span>
                      </div>

                      <h4 className="font-serif text-[22px] font-medium leading-[30.25px] text-foreground">
                        {n.title}
                      </h4>

                      <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                        {n.excerpt}
                      </p>

                      <div className="pt-[10.5px]">
                        <Link
                          href={`/news/${n.slug}`}
                          className="inline-flex items-center gap-[4px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:text-accent"
                        >
                          <span>
                            {isFirst ? "Read story" : "View photo gallery"}
                          </span>
                          <span className="font-[family-name:var(--font-symbol)]">
                            →
                          </span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="pt-[32px]">
                <div className="flex items-center justify-between gap-[16px] rounded-[4px] border border-border bg-surface p-[17px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                    SUBMIT A DISPATCH OR EXIT
                  </span>
                  <Link
                    href="/contact"
                    className="shrink-0 text-[11px] font-bold uppercase leading-[13.2px] tracking-[0.88px] text-accent hover:underline"
                  >
                    CONTRIBUTE →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: GIVE BACK BAND */}
      <section className="bg-brand px-6 py-[64px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px] rounded-[4px] border border-brand-600 bg-brand-700 p-8 lg:p-[49px]">
          <div className="flex flex-col justify-between gap-[32px] lg:flex-row lg:items-center">
            <div className="flex max-w-[672px] flex-col gap-[12px]">
              <div className="flex items-center gap-[8px]">
                <span
                  className="size-[8px] shrink-0 rounded-[12px] bg-accent"
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-brand-200">
                  ENDOWMENT · MENTORSHIP · COMMUNITY
                </span>
              </div>

              <h2 className="font-serif text-[34px] font-normal leading-[1.2] tracking-[-0.6px] text-background sm:text-[40px] sm:leading-[48px]">
                Help the next generation of IIITL students dream bigger.
              </h2>

              <p className="text-[15px] font-normal leading-[24.38px] text-surface-light">
                From hardship travel scholarships to funding open-source
                research fellowships, every alumni contribution strengthens the
                institute’s technical heritage.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-[16px]">
              <Link
                href="/giving"
                className="inline-flex items-center justify-center rounded-[4px] bg-accent px-[20px] pt-[11.5px] pb-[11.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90"
              >
                Contribute to the Fund
              </Link>
              <Link
                href="/directory"
                className="inline-flex items-center justify-center rounded-[4px] border border-border-40 px-[21px] pt-[12.5px] pb-[12.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-background transition-colors hover:bg-white/10"
              >
                Find Alumni Mentors
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
