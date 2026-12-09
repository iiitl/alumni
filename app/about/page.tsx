import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "About" };

const ledgerRows = [
  {
    label: "SYSTEM STATUS",
    value: "Early Release · Active",
    type: "status" as const,
  },
  {
    label: "STEWARDED BY",
    value: "Axios — Technical Society of IIITL",
    type: "text" as const,
  },
  {
    label: "CODEBASE LICENSE",
    value: "AGPL-3.0 (Copyleft)",
    type: "plain" as const,
  },
  {
    label: "CAMPUS SEAT",
    value: "Chak Ganjaria, Lucknow 226002",
    type: "text" as const,
  },
  {
    label: "HISTORICAL RANGE",
    value: "Inaugural 2015 – 2026",
    type: "text" as const,
  },
  {
    label: "REGISTRY SIZE",
    value: "1,240+ Verified Alumni",
    type: "highlight" as const,
  },
  {
    label: "DIRECT DESK",
    value: "alumni@axiosiiitl.dev",
    type: "link" as const,
  },
];

const participationItems = [
  {
    lead: "Claim your identity record:",
    body: "Verify your graduation year and institute email to unlock direct encrypted routing for junior referrals.",
  },
  {
    lead: "Submit archival artifacts:",
    body: "Dispatch photographs, hackathon retrospectives, or Axios technical papers to preserve early institute history.",
  },
  {
    lead: "Host regional gatherings:",
    body: "Convene local chapters in Bangalore, Hyderabad, Delhi-NCR, Pune, or the Bay Area.",
  },
];

const peopleBehind = [
  {
    avatar: "/figma/about/varun-khare.png",
    batch: "'16 CSE (FOUNDING)",
    tag: "#Infrastructure",
    tagTone: "accent" as const,
    name: "Varun Khare",
    role: "Alumni Custodian & Advisory",
    city: "Bengaluru, IN",
    badge: "Staff Eng.",
  },
  {
    avatar: "/figma/about/siddharth-rao.png",
    batch: "'18 IT",
    tag: "#Architecture",
    tagTone: "brand" as const,
    name: "Siddharth Rao",
    role: "Systems & Referral Lead",
    city: "San Francisco, US",
    badge: "Distributed Sys.",
  },
  {
    avatar: "/figma/about/meera-iyer.png",
    batch: "'19 CSAI",
    tag: "#DeepTech",
    tagTone: "accent" as const,
    name: "Meera Iyer",
    role: "Research Mentorship Lead",
    city: "London, UK",
    badge: "PhD Fellow",
  },
  {
    avatar: "/figma/about/kabir-sengupta.png",
    batch: "'25 CSE (AXIOS LEAD)",
    tag: "#Frontend",
    tagTone: "brand" as const,
    name: "Kabir Sengupta",
    role: "Core Platform Maintainer",
    city: "Lucknow Campus",
    badge: "Undergraduate",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-background text-foreground">
      {/* SECTION 1: EDITORIAL HEADER & ARCHIVAL CONTEXT */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-[24px] px-6 pt-[40px] pb-[48px] lg:px-[48px] lg:pt-[48px] lg:pb-[56px]">
          <div className="flex items-center gap-[10px]">
            <span
              className="size-[8px] shrink-0 rounded-[12px] bg-accent"
              aria-hidden="true"
            />
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.54px] text-muted">
              ABOUT THIS PROJECT · ARCHIVE FOLIO 06 · CHAK GANJARIA, LUCKNOW
            </span>
          </div>

          <div className="flex max-w-[896px] flex-col gap-[23.25px]">
            <h1 className="font-serif text-[40px] font-normal leading-[1.12] tracking-[-1.04px] text-foreground sm:text-[52px] sm:leading-[58.24px]">
              Built by students and alumni, for the IIIT Lucknow community.
            </h1>

            <p className="max-w-[768px] pb-[0.75px] text-[18px] font-normal leading-[31.5px] tracking-[-0.09px] text-muted">
              For nearly a decade since our founding in 2015, IIIT Lucknow
              lacked a single open registry connecting graduating cohorts with
              current undergraduates. Axios, the student-led technical society
              of IIITL, initiated this platform as a permanent, non-commercial
              public good — maintaining records, fostering direct referrals, and
              archiving the institute&apos;s evolving history.
            </p>
          </div>

          {/* Visual Campus Anchor Banner */}
          <div className="relative overflow-hidden rounded-[2px] border border-border bg-surface pt-[16px]">
            <div className="relative h-[220px] w-full overflow-hidden sm:h-[320px]">
              <Image
                src="/figma/about/campus-banner.png"
                alt="Permanent Campus — IIIT Lucknow at Chak Ganjaria, Ahmamau"
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1280px) 1184px, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(22,23,25,0.8)] via-[rgba(22,23,25,0.4)] to-transparent px-[24px] py-[16px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-[8px]">
                    <Image
                      src="/figma/about/icon-pin-light.svg"
                      alt=""
                      width={16}
                      height={16}
                      className="size-[16px] shrink-0"
                    />
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-background">
                      PERMANENT CAMPUS · CHAK GANJARIA, AHMAMAU, LUCKNOW 226002
                    </span>
                  </div>

                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-background/80">
                    EST. 2015 · IIIT ACT (PPP)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: NARRATIVE & PROJECT LEDGER (ASYMMETRIC 2-COLUMN BROADSIDE) */}
      <section className="bg-background">
        <div className="mx-auto max-w-[1280px] px-6 py-[48px] lg:px-[48px] lg:py-[64px]">
          <div className="grid grid-cols-1 items-start gap-[48px] lg:grid-cols-12 lg:gap-[64px]">
            {/* Left Editorial Essay (7 Columns) */}
            <article className="flex flex-col lg:col-span-7">
              {/* Narrative Section 1 */}
              <div className="flex flex-col">
                <div className="flex items-center gap-[12px]">
                  <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                    01 / MOTIVATION
                  </span>
                  <span
                    className="h-px flex-1 bg-border"
                    aria-hidden="true"
                  />
                </div>

                <h2 className="pt-[16px] font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.3px] text-foreground">
                  Why we built this
                </h2>

                <p className="pt-[20px] text-[15px] font-normal leading-[25.5px] text-muted">
                  Historically, cohort continuity across Indian technical
                  institutions lives inside ephemeral WhatsApp subgroups, lost
                  Telegram channels, and scattered LinkedIn connections. When a
                  batch crosses the quad at Chak Ganjaria, years of internal
                  institutional memory—such as contest preparation
                  methodologies, open-source playbooks, research lab contacts,
                  and internal engineering culture—gradually dissolve.
                </p>

                <p className="pt-[11.25px] text-[15px] font-normal leading-[25.5px] text-muted">
                  This registry establishes a durable record. Current
                  undergraduates can identify seniors who navigated specific
                  hardware challenges, thesis defenses, or remote engineering
                  hires. Conversely, experienced alumni can find motivated
                  mentees without wading through unsolicited cold-pitch clutter.
                </p>
              </div>

              {/* Narrative Section 2 */}
              <div id="governance" className="scroll-mt-24 pt-[48px]">
                <div className="flex flex-col border-t border-border pt-[41px]">
                  <div className="flex items-center gap-[12px]">
                    <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-brand">
                      02 / GOVERNANCE
                    </span>
                    <span
                      className="h-px flex-1 bg-border"
                      aria-hidden="true"
                    />
                  </div>

                  <h2 className="pt-[16px] font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.3px] text-foreground">
                    Independent &amp; community-run
                  </h2>

                  <p className="pt-[20px] text-[15px] font-normal leading-[25.5px] text-muted">
                    This platform is not an administrative extension of the Dean
                    of Student Affairs or the Registrar&apos;s Office. It is
                    entirely maintained by Axios, the student-led technical
                    society founded by the earliest batches of IIIT Lucknow.
                  </p>

                  <p className="pt-[11px] text-[15px] font-normal leading-[25.5px] text-muted">
                    Being community-governed allows us to move with agility:
                    zero commercial sponsorship, zero data brokerage, and an
                    unyielding commitment to software privacy. All code is
                    public, audited by peers, and committed directly to the
                    commons.
                  </p>
                </div>
              </div>

              {/* Narrative Section 3 */}
              <div className="pt-[48px]">
                <div className="flex flex-col border-t border-border pt-[41px]">
                  <div className="flex items-center gap-[12px]">
                    <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                      03 / PARTICIPATION
                    </span>
                    <span
                      className="h-px flex-1 bg-border"
                      aria-hidden="true"
                    />
                  </div>

                  <h2 className="pt-[16px] font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.3px] text-foreground">
                    How you can help
                  </h2>

                  <p className="pt-[20px] text-[15px] font-normal leading-[25.5px] text-muted">
                    Sustaining a living registry requires steady stewardship
                    from every graduating class:
                  </p>

                  <ul className="flex flex-col gap-[14px] pt-[20px]">
                    {participationItems.map((item) => (
                      <li
                        key={item.lead}
                        className="flex items-start gap-[12px]"
                      >
                        <span
                          className="shrink-0 pt-[4px] font-[family-name:var(--font-symbol)] text-[12px] font-bold leading-[16px] text-accent"
                          aria-hidden="true"
                        >
                          ■
                        </span>
                        <p className="text-[15px] leading-[23.25px] text-foreground">
                          <span className="font-medium">{item.lead}</span>{" "}
                          <span className="font-normal">{item.body}</span>
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            {/* Right Ledger & Registry Card (5 Columns) */}
            <aside
              aria-label="Project ledger and metrics"
              className="lg:col-span-5 lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-104px)] lg:overflow-y-auto lg:overscroll-contain"
            >
              <div className="flex flex-col rounded-[2px] border border-border bg-surface p-[24px] sm:p-[33px]">
                {/* Ledger Header */}
                <div className="flex items-center justify-between gap-2 border-b border-border pb-[17px]">
                  <div className="flex items-center gap-[10px]">
                    <Image
                      src="/figma/about/icon-ledger-badge.svg"
                      alt=""
                      width={20}
                      height={28}
                      className="h-[28px] w-[20px] shrink-0"
                    />
                    <span className="text-[11px] font-bold uppercase leading-[13.2px] tracking-[1.32px] text-foreground">
                      PROJECT LEDGER &amp; METRICS
                    </span>
                  </div>

                  <span className="shrink-0 rounded-[2px] border border-border bg-background px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-brand">
                    FOLIO #2026
                  </span>
                </div>

                {/* Ledger Key-Value Rows */}
                <div className="flex flex-col pb-[24px]">
                  {ledgerRows.map((row, idx) => (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between gap-4 py-[12px] ${
                        idx > 0 ? "border-t border-border" : ""
                      }`}
                    >
                      <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                        {row.label}
                      </span>

                      {row.type === "status" ? (
                        <span className="flex items-center gap-[6px] text-[11px] font-medium leading-[13.2px] tracking-[0.88px] text-foreground">
                          <span
                            className="size-[6px] shrink-0 rounded-[12px] bg-[#047857]"
                            aria-hidden="true"
                          />
                          <span>{row.value}</span>
                        </span>
                      ) : row.type === "highlight" ? (
                        <span className="text-right text-[14px] font-bold leading-[20px] tracking-[0.88px] text-accent">
                          {row.value}
                        </span>
                      ) : row.type === "link" ? (
                        <Link
                          href="/contact"
                          className="text-right text-[11px] font-medium leading-[13.2px] tracking-[0.88px] text-brand hover:underline"
                        >
                          {row.value}
                        </Link>
                      ) : (
                        <span
                          className={`text-right text-[11px] font-medium leading-[13.2px] text-foreground ${
                            row.type === "plain" ? "" : "tracking-[0.88px]"
                          }`}
                        >
                          {row.value}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Underwritten Endowment Notice */}
                <div className="flex items-start gap-[10px] rounded-[2px] border border-border bg-background px-[17px] pt-[21px] pb-[17px]">
                  <Image
                    src="/figma/about/icon-shield.svg"
                    alt=""
                    width={16}
                    height={26}
                    className="h-[26px] w-[16px] shrink-0"
                  />
                  <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                    All hosting, compute, and domain costs are underwritten
                    independently by alumni grants. We never collect recruitment
                    fees, charge membership dues, or monetize identity metadata.
                  </p>
                </div>

                {/* Verification Stamp */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-[32px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                  <span>LEDGER HASH: 9B7E·2015–26</span>
                  <span>ISSUED: LUCKNOW, UP</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION 3: PEOPLE BEHIND THE PLATFORM */}
      <section className="border-t border-border bg-background">
        <div className="mx-auto max-w-[1280px] px-6 py-[48px] lg:px-[48px] lg:py-[64px]">
          <div className="flex flex-col justify-between gap-6 border-b border-border pb-[33px] lg:flex-row lg:items-end">
            <div className="flex flex-col gap-[3px]">
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent">
                CUSTODIANSHIP
              </span>
              <h2 className="pt-[5px] font-serif text-[36px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
                People behind the platform
              </h2>
              <p className="text-[15px] font-normal leading-[23.25px] text-muted">
                Axios society leads, core systems maintainers, and founding
                alumni advisors.
              </p>
            </div>

            <Link
              href="/contact"
              className="inline-flex w-fit shrink-0 items-center gap-[8px] rounded-[2px] border border-border bg-surface px-[15px] py-[9px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>CONTRIBUTE ON GITHUB</span>
              <Image
                src="/figma/about/icon-arrow-15.svg"
                alt=""
                width={16}
                height={24}
                className="h-[24px] w-[16px] shrink-0"
              />
            </Link>
          </div>

          {/* 4-Column Editorial Portrait Ledger Grid */}
          <div className="grid grid-cols-1 gap-[24px] py-[40px] sm:grid-cols-2 lg:grid-cols-4">
            {peopleBehind.map((person) => (
              <article
                key={person.name}
                className="flex flex-col rounded-[2px] border border-border bg-surface p-[17px]"
              >
                <div className="pb-[16px]">
                  <div className="relative aspect-square w-full overflow-hidden border border-border bg-background">
                    <Image
                      src={person.avatar}
                      alt={person.name}
                      fill
                      sizes="(min-width: 1024px) 244px, (min-width: 640px) 45vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pb-[4px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px]">
                  <span className="text-muted">{person.batch}</span>
                  <span
                    className={
                      person.tagTone === "accent" ? "text-accent" : "text-brand"
                    }
                  >
                    {person.tag}
                  </span>
                </div>

                <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  {person.name}
                </h3>

                <p className="pt-[3px] pb-[0.84px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  {person.role}
                </p>

                <div className="pt-[16px]">
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-[13px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px]">
                    <span className="text-muted">{person.city}</span>
                    <span className="text-foreground">{person.badge}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Footnote for Contributors */}
          <div className="flex flex-col justify-between gap-3 border border-border bg-surface-50 px-[21px] py-[17px] lg:flex-row lg:items-center">
            <span className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
              Alongside 24+ active student contributors from Axios Technical
              Society across batches &apos;22, &apos;23, &apos;24, &apos;25, and
              &apos;26.
            </span>

            <Link
              href="/directory"
              className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent transition-opacity hover:opacity-80"
            >
              VIEW FULL CODE ROSTER (GIT COMMITTERS) →
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4: ENGAGEMENT SPLIT: FOR STUDENTS VS FOR ALUMNI */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-6 py-[48px] lg:px-[48px] lg:pt-[65px] lg:pb-[64px]">
          <div className="grid grid-cols-1 border border-border bg-background lg:grid-cols-2">
            {/* Left Panel */}
            <div className="flex flex-col justify-between gap-[37.5px] p-[32px] lg:p-[48px]">
              <div className="flex flex-col gap-[11px]">
                <div className="flex items-center gap-[8px]">
                  <span
                    className="size-[6px] shrink-0 rounded-[12px] bg-brand"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-brand">
                    FOR UNDERGRADUATES &amp; BUILDERS
                  </span>
                </div>

                <h3 className="font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.3px] text-foreground">
                  Contribute code, design, or stories.
                </h3>

                <p className="pt-[5px] text-[15px] font-normal leading-[24.38px] text-muted">
                  Are you an on-campus student interested in distributed
                  directory design, indexing search protocols, or archival
                  journalism? Axios maintains active technical working groups
                  with bi-weekly code sprints every term.
                </p>
              </div>

              <div>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-[2px] bg-foreground px-[24px] pt-[11.5px] pb-[11.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Join Axios Contributors →
                </Link>
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex flex-col justify-between gap-[37.5px] border-t border-border p-[32px] lg:border-t-0 lg:border-l lg:p-[48px] lg:pl-[49px]">
              <div className="flex flex-col gap-[11px]">
                <div className="flex items-center gap-[8px]">
                  <span
                    className="size-[6px] shrink-0 rounded-[12px] bg-accent"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                    FOR ALUMNI &amp; PRACTITIONERS
                  </span>
                </div>

                <h3 className="font-serif text-[30px] font-medium leading-[37.5px] tracking-[-0.3px] text-foreground">
                  Host a city chapter or review student code.
                </h3>

                <p className="pt-[5px] text-[15px] font-normal leading-[24.38px] text-muted">
                  We welcome batch representatives who can host quarterly alumni
                  dinners in Bangalore, Hyderabad, the Bay Area, or Europe—or
                  senior engineers willing to conduct 45-minute code reviews and
                  mock interviews for 3rd and 4th-year cohorts.
                </p>
              </div>

              <div>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center rounded-[2px] bg-accent px-[24px] pt-[11.5px] pb-[11.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Reach Out to Us →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: GROUNDED INSTITUTIONAL DISAVOWAL NOTE */}
      <section className="border-t border-border bg-background">
        <div className="mx-auto max-w-[1280px] px-6 py-[32px] lg:px-[48px] lg:pt-[33px] lg:pb-[32px]">
          <div className="flex items-start gap-[12px] rounded-[2px] border border-border bg-[#edeae1]/70 p-[17px]">
            <span
              className="shrink-0 pt-[2px] font-[family-name:var(--font-symbol)] text-[14px] font-bold leading-[20px] text-accent"
              aria-hidden="true"
            >
              ♦
            </span>
            <p className="text-[11px] font-semibold uppercase leading-[17.88px] tracking-[0.55px] text-muted">
              <strong className="font-black text-foreground">
                LEGAL &amp; ADMINISTRATIVE NOTICE:
              </strong>{" "}
              IIITL ALUMNI IS AN INDEPENDENT COMMUNITY PROJECT CONCEIVED,
              ENGINEERED, AND MAINTAINED BY AXIOS — THE TECHNICAL SOCIETY OF
              IIIT LUCKNOW. IT IS NOT MANAGED, FUNDED, OR ADMINISTERED BY THE
              OFFICIAL ADMINISTRATION OR BOARD OF IIIT LUCKNOW.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
