"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useRef, useState } from "react";
import type { NewsItem } from "@/lib/data";

const categoryTabs = [
  { label: "All", count: "(64)" },
  { label: "Announcements", count: "(18)" },
  { label: "Spotlight", count: "(14)" },
  { label: "Community", count: "(20)" },
  { label: "Research", count: "(12)" },
] as const;

type NewsCategoryTab = (typeof categoryTabs)[number]["label"];

type DispatchStory = {
  date: string;
  dateTone: "brand" | "accent";
  category: string;
  filterGroup: NewsCategoryTab;
  subCategory: string;
  title: string;
  excerpt: string;
  author: string;
  readTime: string;
  href: string;
  thumbnail: string | null;
  thumbnailAlt: string;
};

export default function NewsClient({ news }: { news: NewsItem[] }) {
  const leadStory = news[0];
  const foundersStory = news[1];
  const globalMeetupStory = news[2];

  const dispatchStories: DispatchStory[] = useMemo(
    () => [
      {
        date: "12 MARCH 2026",
        dateTone: "brand",
        category: foundersStory.category.toUpperCase(),
        filterGroup: "Spotlight",
        subCategory: "VENTURE",
        title:
          "Founders Club crosses 50 alumni-built startups, raising over $85M collectively",
        excerpt:
          "From autonomous robotics and developer tooling to climate tech and compiler infrastructure, graduates of the institute are creating impactful engineering companies…",
        author: "By Varun Khare ('16 CSE)",
        readTime: "5 min read",
        href: `/news/${foundersStory.slug}`,
        thumbnail: null,
        thumbnailAlt: "Founder portrait",
      },
      {
        date: "22 FEBRUARY 2026",
        dateTone: "accent",
        category: globalMeetupStory.category.toUpperCase(),
        filterGroup: "Community",
        subCategory: "GLOBAL CHAPTERS",
        title:
          "Global Meetup Week brings IIITL alumni together in 12 cities across 4 continents",
        excerpt:
          "Synchronized casual gatherings took place across San Francisco, London, Berlin, Bengaluru, Hyderabad, and Singapore, documenting the expanding international…",
        author: "By Community Secretariat",
        readTime: "3 min read",
        href: `/news/${globalMeetupStory.slug}`,
        thumbnail: null,
        thumbnailAlt: "Rooftop alumni meetup",
      },
      {
        date: "04 FEBRUARY 2026",
        dateTone: "brand",
        category: "RESEARCH",
        filterGroup: "Research",
        subCategory: "PAPERS & LABS",
        title:
          "Three IIITL graduates publish foundational systems and AI papers at NeurIPS and ICML 2026",
        excerpt:
          "Research on multi-agent reinforcement learning, formal compiler verification, and geometric deep learning authored by alumni at ETH Zurich, DeepMind, and Carnegie…",
        author: "By Dr. Aarav Mehta ('18 CSE)",
        readTime: "7 min read",
        href: `/news/${leadStory.slug}`,
        thumbnail: null,
        thumbnailAlt: "Researcher portrait",
      },
      {
        date: "18 JANUARY 2026",
        dateTone: "accent",
        category: "CAMPUS",
        filterGroup: "Announcements",
        subCategory: "ACADEMIC LEDGER",
        title:
          "Campus update: New innovation lab and fabrication studio opens at Chak Ganjaria",
        excerpt:
          "The 4,000 sq ft research wing features dedicated FPGA testbenches, GPU workstations, and an open hardware bay funded through alumni and departmental…",
        author: "By Axios Technical Society",
        readTime: "4 min read",
        href: `/news/${leadStory.slug}`,
        thumbnail: "/figma/news/campus-fab-lab.png",
        thumbnailAlt:
          "New innovation lab and fabrication studio at IIIT Lucknow Chak Ganjaria campus",
      },
    ],
    [foundersStory.category, foundersStory.slug, globalMeetupStory.category, globalMeetupStory.slug, leadStory.slug]
  );

  const archiveEntries = useMemo(
    () => [
      {
        title: "The Story of the Founding Batch: 2015–2019",
        meta: "OCT 2025 · RETROSPECTIVE · 8 MIN",
        href: `/news/${leadStory.slug}`,
      },
      {
        title: "How Axios Grew from a Dorm Project to Institute Society",
        meta: "AUG 2025 · ESSAY · 6 MIN",
        href: `/news/${foundersStory.slug}`,
      },
      {
        title: "Building Open-Source Infrastructure in College",
        meta: "MAY 2025 · OP-ED · 4 MIN",
        href: `/news/${globalMeetupStory.slug}`,
      },
      {
        title: "Reflections on the First Decade of IIIT Lucknow",
        meta: "DEC 2024 · CHRONICLE · 11 MIN",
        href: `/news/${leadStory.slug}`,
      },
    ],
    [foundersStory.slug, globalMeetupStory.slug, leadStory.slug]
  );

  const [activeTab, setActiveTab] = useState<NewsCategoryTab>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [digestEmail, setDigestEmail] = useState("");
  const [subscribedMessage, setSubscribedMessage] = useState<string | null>(
    null
  );

  const dispatchesRef = useRef<HTMLDivElement>(null);

  const visibleStories = useMemo(() => {
    const base =
      activeTab === "All"
        ? dispatchStories
        : dispatchStories.filter((story) => story.filterGroup === activeTab);

    if (activeTab === "All" && currentPage > 1 && base.length > 0) {
      const offset = (currentPage - 1) % base.length;
      return [...base.slice(offset), ...base.slice(0, offset)];
    }
    return base;
  }, [activeTab, currentPage, dispatchStories]);

  const totalPages = activeTab === "All" ? 8 : 1;

  function handlePageChange(page: number) {
    setCurrentPage(page);
    dispatchesRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = digestEmail.trim();
    if (!cleaned) return;
    setSubscribedMessage(
      `Subscribed ${cleaned} to the Quarterly Ledger dispatch.`
    );
    setDigestEmail("");
  }

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-[32px] px-6 py-[48px] lg:px-[48px] lg:py-[56px]">
        {/* SECTION 1: MASTHEAD LABEL & EDITORIAL HEADER */}
        <section className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-y-2 border-b border-border pb-[11px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
              CHRONICLE &amp; DISPATCHES · VOL. 2026 / 05 · IIIT LUCKNOW CAMPUS
            </span>

            <div className="flex items-center gap-[8px]">
              <span
                className="size-[6px] shrink-0 rounded-[12px] bg-accent"
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                WEEKLY REGISTRY
              </span>
            </div>
          </div>

          <div className="pt-[16px]">
            <div className="flex flex-col justify-between gap-6 pt-[8px] pb-[24px] lg:flex-row lg:items-end">
              <div className="flex max-w-[672px] flex-col gap-[7px]">
                <h1 className="font-serif text-[44px] font-normal leading-[1.1] tracking-[-1.12px] text-foreground sm:text-[56px] sm:leading-[61.6px]">
                  News &amp; Dispatches
                </h1>
                <p className="max-w-[672px] text-[18px] font-normal leading-[29.7px] tracking-[-0.09px] text-muted">
                  Announcements, alumni milestones, research treatises, and
                  recorded transmissions from the IIIT Lucknow community
                  worldwide.
                </p>
              </div>

              <div className="shrink-0">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-[8px] rounded-[2px] border border-border bg-white px-[17px] py-[9px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Image
                    src="/figma/news/icon-edit.svg"
                    alt=""
                    width={15}
                    height={15}
                    className="size-[15px] shrink-0"
                  />
                  <span>SUBMIT A STORY</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: NAV - DISPATCH CATEGORIES */}
        <nav
          aria-label="Dispatch categories"
          className="flex flex-wrap items-center justify-between gap-y-[16px] border-y border-border bg-background py-[13px]"
        >
          <div className="flex items-center gap-[24px] overflow-x-auto">
            {categoryTabs.map((tab) => {
              const isActive = activeTab === tab.label;
              return (
                <button
                  key={tab.label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActiveTab(tab.label);
                    setCurrentPage(1);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-[6px] whitespace-nowrap px-[10px] text-[14px] leading-[18.2px] tracking-[0.14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? "border-b-2 border-accent pt-[4px] pb-[6px] font-semibold text-foreground"
                      : "py-[4px] font-medium text-muted hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted ${
                      isActive ? "" : "opacity-70"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-[16px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
              SORT: CHRONOLOGICAL (DESC)
            </span>
            <span
              className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-border"
              aria-hidden="true"
            >
              |
            </span>
            <Link
              href="#latest-dispatches"
              className="inline-flex items-center gap-[4px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted transition-colors hover:text-foreground"
            >
              <Image
                src="/figma/news/icon-rss.svg"
                alt=""
                width={16}
                height={16}
                className="size-[16px] shrink-0"
              />
              <span>FEED</span>
            </Link>
          </div>
        </nav>

        {/* SECTION 3: FEATURED LEAD STORY (ARCHIVAL BROADSIDE) */}
        <section className="rounded-[2px] border border-border bg-[#f5f3ed] p-6 lg:p-[33px]">
          <div className="grid grid-cols-1 items-center gap-[32px] lg:grid-cols-12">
            {/* Lead Visual (7 cols) */}
            <div className="flex flex-col lg:col-span-7">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-border bg-[#e4e2dd]">
                <Image
                  src="/figma/news/lead-hardware-lab.png"
                  alt="AY 2025–26 Student Grant recipients prototyping autonomous hardware in the library testbed"
                  fill
                  priority
                  sizes="(min-width: 1024px) 632px, 100vw"
                  className="object-cover"
                />
                <div className="absolute top-[12px] left-[12px] rounded-[2px] border border-border bg-background/90 px-[11px] pt-[2px] pb-[3.19px] backdrop-blur-[4px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground">
                    CAMPUS FOLIO · CHAK GANJARIA
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-[8px] pt-[10px]">
                <div className="w-[40px] shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground">
                  <div>FIG.</div>
                  <div>01</div>
                </div>
                <p className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                  — AY 2025–26 Student Grant recipients prototyping autonomous
                  hardware in the library testbed.
                </p>
              </div>
            </div>

            {/* Lead Narrative (5 cols) */}
            <div className="flex h-full flex-col justify-between lg:col-span-5">
              <div className="flex flex-col items-start gap-[12px] pt-[6px]">
                <div className="flex items-center gap-[8px]">
                  <span
                    className="size-[8px] shrink-0 rounded-[12px] bg-accent"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent">
                    ANNOUNCEMENT · 30 MARCH 2026 · VOL. 2026 / 05
                  </span>
                </div>

                <Link
                  href={`/news/${leadStory.slug}`}
                  className="pt-[4.4px] transition-colors hover:text-brand"
                >
                  <h2 className="font-serif text-[32px] font-normal leading-[1.2] tracking-[-0.6px] text-foreground sm:text-[40px] sm:leading-[48px]">
                    {leadStory.title}
                  </h2>
                </Link>

                <p className="text-[15px] font-normal leading-[24.38px] text-muted">
                  Spearheaded by graduates from the founding 2015 to 2020
                  cohorts, this collective endowment provides seed grants,
                  travel stipends for tier-one academic conferences, and
                  prototyping budgets for undergraduate research capstones
                  administered openly by Axios.
                </p>
              </div>

              <div className="pt-[24px] lg:pt-[70px]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-[17px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                    BY AXIOS EDITORIAL DESK · 4 MIN READ
                  </span>
                  <Link
                    href={`/news/${leadStory.slug}`}
                    className="inline-flex items-center gap-[4px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-accent transition-opacity hover:opacity-80"
                  >
                    <span>Read full story</span>
                    <Image
                      src="/figma/news/icon-arrow-right-16.svg"
                      alt=""
                      width={16}
                      height={16}
                      className="size-[16px] shrink-0"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: TWO-COLUMN PRIMARY DISPATCH FEED & EDITORIAL SIDEBAR */}
        <section
          id="latest-dispatches"
          ref={dispatchesRef}
          className="grid scroll-mt-[88px] grid-cols-1 items-start gap-[40px] pt-[24px] lg:grid-cols-12"
        >
          {/* Primary Column: 8 Cols */}
          <div className="flex flex-col lg:col-span-8">
            <div className="pb-[24px]">
              <div className="flex items-center justify-between border-b border-border pb-[9px]">
                <h3 className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  LATEST DISPATCHES &amp; RECORDS
                </h3>
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                  SHOWING 1–{visibleStories.length} OF{" "}
                  {activeTab === "All" ? 64 : visibleStories.length}
                </span>
              </div>
            </div>

            <div className="flex flex-col">
              {visibleStories.map((story, idx) => (
                <article
                  key={story.title}
                  className={`flex flex-col-reverse gap-[24px] sm:flex-row sm:items-start ${
                    idx === 0
                      ? "pb-[24px]"
                      : "border-t border-border pt-[25px] pb-[24px]"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-[7.3px]">
                    <div className="flex flex-wrap items-center gap-[8px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px]">
                      <span
                        className={
                          story.dateTone === "brand"
                            ? "text-brand"
                            : "text-accent"
                        }
                      >
                        {story.date}
                      </span>
                      <span className="text-muted" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-muted">{story.category}</span>
                      <span className="text-muted" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-muted">{story.subCategory}</span>
                    </div>

                    <Link
                      href={story.href}
                      className="transition-colors hover:text-brand"
                    >
                      <h4 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                        {story.title}
                      </h4>
                    </Link>

                    <p className="line-clamp-2 text-[15px] font-normal leading-[23.25px] text-muted">
                      {story.excerpt}
                    </p>

                    <div className="flex flex-wrap items-center gap-[12px] pt-[8.7px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                      <span>{story.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{story.readTime}</span>
                    </div>
                  </div>

                  <div className="relative h-[112px] w-[144px] shrink-0 overflow-hidden rounded-[2px] border border-border bg-[#e4e2dd]">
                    {story.thumbnail && (
                      <Image
                        src={story.thumbnail}
                        alt={story.thumbnailAlt}
                        fill
                        sizes="144px"
                        className="object-cover"
                      />
                    )}
                  </div>
                </article>
              ))}
            </div>

            {/* Archival Ledger Pagination */}
            <div className="pt-[32px]">
              <div className="flex flex-wrap items-center justify-between gap-[16px] border-t border-border pt-[25px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                  ARCHIVE FOLIO: PAGE {String(currentPage).padStart(2, "0")} OF{" "}
                  {String(totalPages).padStart(2, "0")}
                </span>

                <div className="flex items-center gap-[6px]">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() =>
                      handlePageChange(Math.max(1, currentPage - 1))
                    }
                    className={`rounded-[2px] border border-border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                      currentPage <= 1
                        ? "cursor-not-allowed text-muted/50"
                        : "cursor-pointer bg-background text-foreground transition-colors hover:bg-surface"
                    }`}
                  >
                    ← Previous
                  </button>
                  {[1, 2, 3].map((pageNum) => {
                    const isDisabled = pageNum > totalPages;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        disabled={isDisabled}
                        aria-current={
                          currentPage === pageNum ? "page" : undefined
                        }
                        onClick={() => handlePageChange(pageNum)}
                        className={`rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] transition-colors ${
                          currentPage === pageNum
                            ? "cursor-pointer border-foreground bg-foreground text-white"
                            : isDisabled
                              ? "cursor-not-allowed border-border text-muted/40"
                              : "cursor-pointer border-border bg-background text-foreground hover:bg-surface"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <span className="px-[4px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                    …
                  </span>
                  <button
                    type="button"
                    disabled={totalPages < 8}
                    aria-current={currentPage === 8 ? "page" : undefined}
                    onClick={() => handlePageChange(8)}
                    className={`rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] transition-colors ${
                      currentPage === 8
                        ? "cursor-pointer border-foreground bg-foreground text-white"
                        : totalPages < 8
                          ? "cursor-not-allowed border-border text-muted/40"
                          : "cursor-pointer border-border bg-background text-foreground hover:bg-surface"
                    }`}
                  >
                    8
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      handlePageChange(Math.min(totalPages, currentPage + 1))
                    }
                    className={`rounded-[2px] border border-border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] transition-colors ${
                      currentPage >= totalPages
                        ? "cursor-not-allowed text-muted/50"
                        : "cursor-pointer text-foreground hover:bg-surface"
                    }`}
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Column: 4 Cols (Sticky Independently Scrollable Sidebar) */}
          <aside
            aria-label="Quarterly digest and archival dispatches"
            className="flex flex-col border-border lg:col-span-4 lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-104px)] lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:pl-[25px]"
          >
            {/* Newsletter Box: Quarterly Digest */}
            <div className="flex flex-col gap-[8px] rounded-[2px] border border-border bg-surface p-[25px]">
              <div className="flex items-center justify-between border-b border-border pb-[13px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  QUARTERLY LEDGER
                </span>
                <Image
                  src="/figma/news/icon-mail-badge.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="size-[18px] shrink-0"
                />
              </div>

              <h4
                id="newsletter-heading"
                className="pt-[4px] font-serif text-[22px] font-medium leading-[28.6px] text-foreground"
              >
                Stay in the loop
              </h4>

              <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                A quarterly print-styled email dispatch curating the best alumni
                essays, startup launches, research papers, and campus news. No
                spam, ever.
              </p>

              <form
                aria-labelledby="newsletter-heading"
                onSubmit={handleSubscribe}
                className="flex flex-col gap-[10px] py-[8px] pt-[18px]"
              >
                <div>
                  <label htmlFor="digest-email" className="sr-only">
                    Alumni email address
                  </label>
                  <input
                    id="digest-email"
                    name="email"
                    type="email"
                    value={digestEmail}
                    onChange={(e) => setDigestEmail(e.target.value)}
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    placeholder="name@alumni.iiitl.ac.in"
                    className="w-full rounded-[2px] border border-border bg-white px-[13px] pt-[9px] pb-[10.84px] text-[13px] font-normal tracking-[0.065px] text-foreground placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-[2px] bg-accent px-[16px] pt-[7px] pb-[8.19px] text-center text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  SUBSCRIBE TO DIGEST
                </button>

                {subscribedMessage && (
                  <p
                    role="status"
                    className="rounded-[2px] border border-[#059669]/30 bg-[#059669]/10 px-3 py-2 text-[12px] leading-[16px] text-[#059669]"
                  >
                    {subscribedMessage}
                  </p>
                )}
              </form>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-[13px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                <span>ISSUED QUARTERLY</span>
                <span>1,180+ SUBSCRIBERS</span>
              </div>
            </div>

            {/* Archival Ledger: From the Archive */}
            <div className="pt-[32px]">
              <div className="flex items-center justify-between border-b border-border pb-[9px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  FROM THE ARCHIVE
                </span>
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent">
                  2015–2025
                </span>
              </div>

              <div className="pt-[12px]">
                {archiveEntries.map((entry, idx) => (
                  <div
                    key={entry.title}
                    className={
                      idx === 0
                        ? "pt-[13px] pb-[14px]"
                        : "border-t border-border py-[14px]"
                    }
                  >
                    <Link
                      href={entry.href}
                      className="group flex flex-col gap-[3px]"
                    >
                      <span className="font-serif text-[16.8px] font-normal leading-[23.1px] text-foreground transition-colors group-hover:text-brand">
                        {entry.title}
                      </span>
                      <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                        {entry.meta}
                      </span>
                    </Link>
                  </div>
                ))}
              </div>

              <div className="pt-[16px]">
                <Link
                  href="/events"
                  className="inline-flex items-center gap-[6px] text-[13px] font-medium leading-[18.85px] tracking-[0.065px] text-accent transition-opacity hover:opacity-80"
                >
                  <span>Browse full dispatches archive (2015–2025)</span>
                  <Image
                    src="/figma/news/icon-arrow-right-15.svg"
                    alt=""
                    width={15}
                    height={15}
                    className="size-[15px] shrink-0"
                  />
                </Link>
              </div>
            </div>

            {/* Archival Submissions Desk Callout */}
            <div className="pt-[32px]">
              <div className="flex flex-col gap-[12px] rounded-[2px] border border-border bg-background px-[21px] pt-[21px] pb-[24.82px]">
                <div className="flex items-center gap-[8px]">
                  <Image
                    src="/figma/news/icon-newspaper.svg"
                    alt=""
                    width={18}
                    height={18}
                    className="size-[18px] shrink-0"
                  />
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                    DESK SUBMISSION
                  </span>
                </div>

                <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                  Have news, a published paper, or a funding announcement to
                  share? Dispatches are reviewed weekly by the editorial team.
                </p>

                <Link
                  href="/contact"
                  className="inline-flex items-center gap-[4px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground transition-colors hover:text-accent"
                >
                  <span>SUBMIT VIA DISPATCH DESK</span>
                  <span
                    className="font-[family-name:var(--font-symbol)] font-bold"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
