"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

export type JobItem = {
  title: string;
  company: string;
  location: string;
  type: string;
  postedBy: string;
};

const metricStrip = [
  { label: "OPEN REGISTRY", value: "48 Active Roles", accent: false },
  { label: "HIRING NETWORK", value: "34 Alumni Managers", accent: false },
  { label: "FOOTPRINT", value: "12 Cities & Remote", accent: false },
  {
    label: "INTERNAL BENCHMARK",
    value: "94% Referral Response",
    accent: true,
  },
];

const roleFilterPills = [
  "ALL (48)",
  "FULL-TIME (32)",
  "INTERNSHIP (9)",
  "RESEARCH / FELLOW (4)",
  "FOUNDING TEAM (3)",
] as const;

const jobPresentations = [
  {
    badgeBg: "bg-foreground",
    featured: true,
    workMode: "Remote / Flexible",
    compBadge: "$140K - $190K + EQUITY",
    expBadge: "FOUNDING TEAM",
    skillsBadge: "RUST, TYPESCRIPT, AI",
    avatar: "/figma/jobs/pooja-nambiar.png",
    posterRole: "Co-founder & CTO",
    posterAffiliation: "'17 CSE (Founding Cohort)",
    ctaLabel: "View & Request Referral",
    level: "founding",
  },
  {
    badgeBg: "bg-brand",
    featured: false,
    workMode: "Hybrid",
    compBadge: "COMPETITIVE STIPEND",
    expBadge: "6 MONTHS",
    skillsBadge: "GOLANG, KUBERNETES, AWS",
    avatar: "/figma/jobs/aarav-mehta.png",
    posterRole: "Senior SWE",
    posterAffiliation: "'19 CSE · Hiring Team",
    ctaLabel: "Request Referral",
    level: "intern",
  },
  {
    badgeBg: "bg-accent",
    featured: false,
    workMode: "On-site / Hybrid",
    compBadge: "TIER-1 AI LAB",
    expBadge: "2–4 YRS EXP",
    skillsBadge: "PYTORCH, LLM, CUDA",
    avatar: "/figma/jobs/siddharth-rao.png",
    posterRole: "Principal ML Architect",
    posterAffiliation: "'18 CSE · Research Guild",
    ctaLabel: "Referral & Guidance",
    level: "senior",
  },
];

const honorCodeItems = [
  {
    title: "01. RESPONSIVENESS",
    body: "Alumni commit to review and respond to incoming requests within 5 business days.",
  },
  {
    title: "02. SPECIFICITY",
    body: "Applicants must provide job ID, targeted cover notes, and aligned CVs — no blank bulk emails.",
  },
  {
    title: "03. CANDID FEEDBACK",
    body: "Direct, constructive feedback on resume-fit builds a stronger technical standard across cohorts.",
  },
];

const topHiringHubs = [
  { company: "Google", count: "14 ALUMNI REFERRERS" },
  { company: "Razorpay", count: "9 ALUMNI REFERRERS" },
  { company: "Atlassian", count: "7 ALUMNI REFERRERS" },
  { company: "Microsoft", count: "6 ALUMNI REFERRERS" },
  { company: "YC Portfolio Startups", count: "12 ALUMNI REFERRERS" },
];

function getCompanyInitials(company: string) {
  const words = company.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return company.slice(0, 2).toUpperCase();
}

function getPosterName(postedBy: string) {
  return postedBy.split(",")[0]?.trim() || postedBy;
}

export default function JobsClient({ jobs }: { jobs: JobItem[] }) {
  const baseJobs = useMemo(
    () =>
      jobs.map((job, i) => ({
        job,
        meta: jobPresentations[i % jobPresentations.length],
        index: i,
      })),
    [jobs]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [activePill, setActivePill] =
    useState<(typeof roleFilterPills)[number]>("ALL (48)");
  const [locationFilter, setLocationFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [directReferralsOnly, setDirectReferralsOnly] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedJob, setSelectedJob] = useState<(typeof baseJobs)[number] | null>(
    null
  );
  const [referralSent, setReferralSent] = useState(false);
  const [referralNote, setReferralNote] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");

  const ledgerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedJob(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseJobs.filter(({ job, meta }) => {
      if (q) {
        const haystack = [
          job.title,
          job.company,
          job.location,
          job.type,
          job.postedBy,
          meta.skillsBadge,
          meta.workMode,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (activePill !== "ALL (48)") {
        if (activePill.startsWith("FULL-TIME") && job.type !== "Full-time")
          return false;
        if (activePill.startsWith("INTERNSHIP") && job.type !== "Internship")
          return false;
        if (
          activePill.startsWith("RESEARCH") &&
          !job.title.toLowerCase().includes("research")
        )
          return false;
        if (
          activePill.startsWith("FOUNDING") &&
          !job.title.toLowerCase().includes("founding")
        )
          return false;
      }

      if (locationFilter !== "all") {
        const loc = `${job.location} ${meta.workMode}`.toLowerCase();
        if (locationFilter === "bengaluru" && !loc.includes("bengaluru"))
          return false;
        if (locationFilter === "remote" && !loc.includes("remote"))
          return false;
        if (locationFilter === "sf" && !loc.includes("san francisco"))
          return false;
      }

      if (levelFilter !== "all" && meta.level !== levelFilter) {
        return false;
      }

      if (directReferralsOnly && !job.postedBy) {
        return false;
      }

      return true;
    });
  }, [
    baseJobs,
    searchQuery,
    activePill,
    locationFilter,
    levelFilter,
    directReferralsOnly,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    activePill !== "ALL (48)" ||
    locationFilter !== "all" ||
    levelFilter !== "all" ||
    !directReferralsOnly;

  function resetFilters() {
    setSearchQuery("");
    setActivePill("ALL (48)");
    setLocationFilter("all");
    setLevelFilter("all");
    setDirectReferralsOnly(true);
    setCurrentPage(1);
  }

  function handlePageClick(page: number) {
    setCurrentPage(page);
    ledgerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openReferralModal(entry: (typeof baseJobs)[number]) {
    setSelectedJob(entry);
    setReferralSent(false);
    setReferralNote("");
    setResumeUrl("");
  }

  function handleReferralSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!referralNote.trim()) return;
    setReferralSent(true);
  }

  return (
    <div className="bg-background text-foreground">
      {/* SECTION 1 & 2: ARCHIVE META, HEADER & METRIC STRIP */}
      <section className="px-6 pt-[32px] pb-[40px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px]">
          <div className="flex flex-col justify-between gap-[24px] pb-[24px] lg:flex-row lg:items-end">
            <div className="flex max-w-[768px] flex-col gap-[7px]">
              <div className="flex items-center gap-[8px]">
                <span
                  className="size-[8px] shrink-0 rounded-[12px] bg-accent"
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                  DISPATCH BOARD · VOL. 2026 / 02 · VERIFIED HIRING DESK
                </span>
              </div>

              <h1 className="pt-px font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
                Alumni Jobs &amp; Referrals
              </h1>

              <p className="text-[15px] font-normal leading-[23.25px] text-muted">
                Roles shared directly by IIIT Lucknow graduates — apply directly
                or reach out for internal referrals.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-[16px]">
              <Link
                href="#honor-code"
                className="text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-muted underline decoration-border decoration-1 underline-offset-4 transition-colors hover:text-foreground"
              >
                Referral Guidelines →
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-[6px] rounded-[4px] bg-accent px-[20px] pt-[9.5px] pb-[9.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90"
              >
                <Image
                  src="/figma/jobs/icon-plus.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="size-[18px] shrink-0"
                />
                <span>Post a Role</span>
              </Link>
            </div>
          </div>

          {/* Metric Strip (Ledger Bar) */}
          <div className="grid grid-cols-1 rounded-[2px] border border-border bg-[#f5f3ed] sm:grid-cols-2 lg:grid-cols-4">
            {metricStrip.map((metric, idx) => (
              <div
                key={metric.label}
                className={`flex flex-col justify-center px-[16px] pt-[15px] pb-[16px] ${
                  idx === 1
                    ? "border-t border-border sm:border-t-0 sm:border-l sm:pl-[17px]"
                    : idx === 2
                      ? "border-t border-border lg:border-t-0 lg:border-l lg:pl-[17px]"
                      : idx === 3
                        ? "border-t border-border sm:border-l lg:border-t-0 lg:pl-[17px]"
                        : ""
                }`}
              >
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  {metric.label}
                </span>
                <span
                  className={`pt-[2px] font-serif text-[22px] font-semibold leading-[28.6px] ${
                    metric.accent ? "text-accent" : "text-foreground"
                  }`}
                >
                  {metric.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: HORIZONTAL FILTER & SEARCH BAR */}
      <section className="border-y border-border bg-[#edeae1]/60 px-6 py-[13px] backdrop-blur-[4px] lg:px-[48px]">
        <div className="mx-auto flex max-w-[1184px] flex-wrap items-center gap-[12px] lg:flex-nowrap">
          <div className="relative flex min-w-[80px] flex-1 items-center">
            <label htmlFor="jobs-search" className="sr-only">
              Search roles by title, company, or skill
            </label>
            <span className="pointer-events-none absolute left-[12px] flex items-center justify-center">
              <Image
                src="/figma/jobs/icon-search.svg"
                alt=""
                width={14}
                height={14}
                className="size-[13.5px]"
              />
            </span>
            <input
              id="jobs-search"
              name="q"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="Search roles"
              className="h-[32.84px] w-full rounded-[2px] border border-border bg-white pr-[10px] pl-[34px] text-[13px] text-foreground placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>

          <div className="flex max-w-full shrink-0 items-center gap-[6px] overflow-x-auto lg:overflow-visible">
            {roleFilterPills.map((pill) => {
              const active = activePill === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setActivePill(pill);
                    setCurrentPage(1);
                  }}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[2px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active
                      ? "bg-foreground px-[11px] pt-[5px] pb-[6.19px] text-white"
                      : "border border-border bg-white px-[11px] pt-[6px] pb-[7.19px] text-muted hover:text-foreground"
                  }`}
                >
                  {pill}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-[10px]">
            <div className="relative flex items-center">
              <label htmlFor="jobs-location" className="sr-only">
                Filter by location
              </label>
              <select
                id="jobs-location"
                name="location"
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="cursor-pointer appearance-none [-webkit-appearance:none] [-moz-appearance:none] rounded-[2px] border border-border bg-white py-[7px] pr-[30px] pl-[12px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:w-[138px]"
              >
                <option value="all">All Locations</option>
                <option value="bengaluru">Bengaluru, IN</option>
                <option value="remote">Remote</option>
                <option value="sf">San Francisco, CA</option>
              </select>
              <span className="pointer-events-none absolute right-[10px] flex size-[16px] items-center justify-center">
                <Image
                  src="/figma/jobs/icon-chevron-down.svg"
                  alt=""
                  width={8}
                  height={5}
                  className="h-[4.93px] w-[8px]"
                />
              </span>
            </div>

            <div className="relative flex items-center">
              <label htmlFor="jobs-level" className="sr-only">
                Filter by experience level
              </label>
              <select
                id="jobs-level"
                name="level"
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="cursor-pointer appearance-none [-webkit-appearance:none] [-moz-appearance:none] rounded-[2px] border border-border bg-white py-[7px] pr-[30px] pl-[12px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:w-[132px]"
              >
                <option value="all">All Levels</option>
                <option value="intern">Intern / New Grad</option>
                <option value="senior">Senior / Staff</option>
                <option value="founding">Founding Team</option>
              </select>
              <span className="pointer-events-none absolute right-[10px] flex size-[16px] items-center justify-center">
                <Image
                  src="/figma/jobs/icon-chevron-down.svg"
                  alt=""
                  width={8}
                  height={5}
                  className="h-[4.93px] w-[8px]"
                />
              </span>
            </div>

            <label
              htmlFor="direct-referrals"
              className="flex cursor-pointer items-center gap-[8px] border-l border-border pl-[9px]"
            >
              <input
                id="direct-referrals"
                type="checkbox"
                checked={directReferralsOnly}
                onChange={(e) => {
                  setDirectReferralsOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                className="size-[16px] shrink-0 cursor-pointer rounded-[2.5px] border border-[#767676] bg-white accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
              <span className="flex items-center gap-[4px]">
                <span
                  className="size-[6px] shrink-0 rounded-[12px] bg-status-active"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                  DIRECT REFERRALS ONLY
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* SECTION 4: MAIN LAYOUT (ASYMMETRIC 2-COLUMN BROADSHEET GRID) */}
      <section className="mx-auto max-w-[1280px] px-6 py-[40px] lg:px-[48px]">
        <div className="grid grid-cols-1 items-start gap-[32px] lg:grid-cols-12">
          {/* LEFT COLUMN: High-Signal Job Ledger (8 cols) */}
          <div
            ref={ledgerRef}
            className="scroll-mt-[88px] overflow-hidden rounded-[2px] border border-border bg-white lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-[12px] bg-[#f5f3ed] px-[24px] py-[12px]">
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                INDEX: LATEST OPPORTUNITIES &amp; COHORTS
              </span>
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                SORT: RECENTLY LODGED
              </span>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 border-t border-border p-10 text-center">
                <p className="font-serif text-[22px] font-medium text-foreground">
                  No roles match your current filters.
                </p>
                <p className="text-[13px] text-muted">
                  Try widening your location, level, or search query.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer rounded-[2px] border border-border bg-surface px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.88px] text-accent hover:border-foreground"
                >
                  RESET FILTERS
                </button>
              </div>
            ) : (
              <div>
                {filteredJobs.map((entry) => {
                  const { job: j, meta, index: i } = entry;
                  const posterName = getPosterName(j.postedBy);
                  const initials = getCompanyInitials(j.company);

                  return (
                    <article
                      key={`${j.title}-${i}`}
                      className="flex flex-col gap-[24px] border-t border-border px-[24px] pt-[25px] pb-[24px] md:flex-row md:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-[16px]">
                        <div
                          className={`flex size-[44px] shrink-0 items-center justify-center rounded-[2px] ${meta.badgeBg}`}
                        >
                          <span className="text-[16px] font-semibold leading-[24px] tracking-[0.8px] text-background">
                            {initials}
                          </span>
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
                          <div className="flex flex-col items-start gap-[10px]">
                            <h2 className="font-sans text-[16px] font-semibold leading-[24px] text-foreground">
                              {j.title}
                            </h2>
                            {meta.featured && (
                              <span className="border border-accent/40 bg-accent/5 px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent">
                                FEATURED
                              </span>
                            )}
                          </div>

                          <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                            {j.company} · {j.location} · {meta.workMode}
                          </p>

                          <div className="flex flex-wrap gap-[8px] pt-[5px]">
                            <span className="rounded-[2px] bg-surface px-[8px] pt-px pb-[2.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                              {j.type.toUpperCase()}
                            </span>
                            <span className="rounded-[2px] bg-surface px-[8px] pt-px pb-[2.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                              {meta.compBadge}
                            </span>
                            <span className="rounded-[2px] bg-surface px-[8px] pt-px pb-[2.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                              {meta.expBadge}
                            </span>
                            <span className="rounded-[2px] bg-[#f5f3ed] px-[8px] pt-px pb-[2.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                              {meta.skillsBadge}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col justify-between gap-[8px] border-t border-border pt-[16px] md:w-[256px] md:border-t-0 md:border-l md:pt-0 md:pl-[20px]">
                        <div className="flex flex-col gap-[3px]">
                          <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                            POSTED BY
                          </span>

                          <div className="flex items-center gap-[10px] pt-px">
                            <div className="relative size-[32px] shrink-0 overflow-hidden rounded-[12px] border border-border">
                              <Image
                                src={meta.avatar}
                                alt={posterName}
                                fill
                                priority
                                sizes="32px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-medium leading-[18.85px] tracking-[0.065px] text-foreground">
                                {posterName}
                              </div>
                              <div className="truncate text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                                {meta.posterRole}
                              </div>
                            </div>
                          </div>

                          <div className="text-[11px] font-medium leading-[13.2px] tracking-[0.88px] text-brand">
                            {meta.posterAffiliation}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openReferralModal(entry)}
                          className="w-fit cursor-pointer pt-[4px] text-left text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-accent transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          {meta.ctaLabel} →
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination & Ledger Status */}
            <div className="flex flex-wrap items-center justify-between gap-[16px] border-t border-border bg-[#f5f3ed] px-[24px] pt-[25px] pb-[24px]">
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                SHOWING {filteredJobs.length} OF{" "}
                {hasActiveFilters ? jobs.length : 48} ACTIVE OPENINGS
              </span>

              <div className="flex items-center gap-[6px]">
                {[1, 2, 3].map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    aria-current={currentPage === pageNum ? "page" : undefined}
                    onClick={() => handlePageClick(pageNum)}
                    className={`flex size-[32px] cursor-pointer items-center justify-center rounded-[2px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                      currentPage === pageNum
                        ? "bg-foreground text-white"
                        : "border border-border bg-white text-foreground hover:bg-surface"
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <span className="px-[4px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                  ...
                </span>
                <button
                  type="button"
                  onClick={() => handlePageClick(currentPage < 3 ? currentPage + 1 : 1)}
                  className="flex h-[32px] cursor-pointer items-center justify-center rounded-[2px] border border-border bg-white px-[13px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground hover:bg-surface"
                >
                  NEXT →
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Independently Scrollable Archival Rail (4 cols) */}
          <aside
            aria-label="Hiring information and referral honor code"
            className="flex flex-col gap-[24px] lg:col-span-4 lg:sticky lg:top-[96px] lg:max-h-[calc(100dvh-112px)] lg:overflow-y-auto lg:overscroll-contain"
          >
            <div className="flex flex-col gap-[23px] rounded-[2px] border border-border bg-[#edeae1]/40 px-[25px] pt-[24px] pb-[25px]">
              {/* Box 1: Hiring For Your Team */}
              <div className="flex flex-col gap-[10.8px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                  HIRING FOR YOUR TEAM?
                </span>
                <h3 className="pt-[1.2px] font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  Post a role to the alumni network.
                </h3>
                <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  Posting takes 2 minutes and reaches 1,200+ verified IIIT
                  Lucknow graduates, researchers, and senior students across 14
                  countries.
                </p>

                <ul className="flex flex-col gap-[8px] pt-[5.21px] pb-[9.2px]">
                  {[
                    "100% verified alumni & student audience",
                    "Filter incoming referral requests directly",
                    "Zero spam, zero agency headhunter listings",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-[8px]">
                      <Image
                        src="/figma/jobs/icon-check.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="size-[16px] shrink-0"
                      />
                      <span className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-foreground">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center rounded-[4px] bg-foreground px-[16px] pt-[9.5px] pb-[9.69px] text-center text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white transition-opacity hover:opacity-90"
                >
                  + Post a Free Alumni Listing
                </Link>
              </div>

              <div className="h-px w-full bg-border" />

              {/* Box 2: The Referral Honor Code */}
              <div id="honor-code" className="flex flex-col gap-[12px] scroll-mt-24">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                    COMMUNITY CODE
                  </span>
                  <Image
                    src="/figma/jobs/icon-shield.svg"
                    alt=""
                    width={18}
                    height={18}
                    className="size-[18px] shrink-0"
                  />
                </div>

                <h4 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  The IIITL Referral Honor Code
                </h4>

                <div className="flex flex-col gap-[10px] rounded-[2px] border border-border bg-white px-[15px] pt-[14px] pb-[15px]">
                  {honorCodeItems.map((rule, idx) => (
                    <div
                      key={rule.title}
                      className={`flex flex-col gap-px ${
                        idx > 0 ? "border-t border-border pt-[8px]" : ""
                      }`}
                    >
                      <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent">
                        {rule.title}
                      </span>
                      <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                        {rule.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="h-px w-full bg-border" />

              {/* Box 3: Top Hiring Hubs */}
              <div className="flex flex-col gap-[12px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  NETWORK DENSITY
                </span>
                <h4 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  Top Hiring Hubs
                </h4>

                <div className="border-t border-border">
                  {topHiringHubs.map((hub, idx) => (
                    <div
                      key={hub.company}
                      className={`flex items-center justify-between gap-[12px] py-[8px] ${
                        idx > 0 ? "border-t border-border" : ""
                      }`}
                    >
                      <span className="text-[13px] font-medium leading-[18.85px] tracking-[0.065px] text-foreground">
                        {hub.company}
                      </span>
                      <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
                        {hub.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Archival Dispatch Stamp Badge */}
            <div className="flex items-center gap-[12px] rounded-[2px] border border-border bg-[#f5f3ed] p-[17px]">
              <Image
                src="/figma/jobs/icon-ledger.svg"
                alt=""
                width={24}
                height={32}
                className="h-[32px] w-[24.02px] shrink-0"
              />
              <div className="flex flex-col gap-px">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-foreground">
                  AXIOS CAREER LEDGER
                </span>
                <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  Syncing career tracks across batches ’15 through ’25.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* SECTION 5: BOTTOM REASSURANCE STRIP */}
      <section className="border-t border-border bg-surface pt-[25px] pb-[24px]">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-[16px] px-6 lg:flex-row lg:items-center lg:px-[48px]">
          <div className="flex max-w-[768px] items-start gap-[12px] sm:items-center">
            <span
              className="shrink-0 font-[family-name:var(--font-symbol)] text-[18px] leading-[28px] text-accent"
              aria-hidden="true"
            >
              ♦
            </span>
            <p className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
              <strong className="font-bold">Notice:</strong> All job listings
              and referral connections on this board are organized independently
              by alumni in Axios Technical Society. We never sell candidate
              data, charge placement fees, or entertain commercial recruitment
              agency syndicates.
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
            ETHICAL HIRING LEDGER · 2026
          </span>
        </div>
      </section>

      {selectedJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="referral-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="w-full max-w-[500px] rounded-[4px] border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[1.1px] text-accent">
                  INTERNAL REFERRAL REQUEST
                </span>
                <h2
                  id="referral-modal-title"
                  className="mt-1 font-serif text-[24px] font-medium text-foreground"
                >
                  {selectedJob.job.title}
                </h2>
                <p className="text-[13px] text-muted">
                  {selectedJob.job.company} · {selectedJob.job.location} ·{" "}
                  {selectedJob.meta.workMode}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedJob(null)}
                className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-[12px] text-muted hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {referralSent ? (
              <div className="mt-5 space-y-4">
                <div
                  role="status"
                  className="rounded-[4px] border border-[#059669]/30 bg-[#059669]/10 p-4 text-[13px] leading-[19.5px] text-[#059669]"
                >
                  Referral request logged for{" "}
                  <strong>{getPosterName(selectedJob.job.postedBy)}</strong> (
                  {selectedJob.meta.posterAffiliation}). Sign in with your
                  institute email to track status and attach verified CV updates.
                </div>
                <div className="flex items-center justify-end gap-3">
                  <Link
                    href="/login"
                    className="rounded-[4px] bg-accent px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
                  >
                    Sign in to Track →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className="cursor-pointer rounded-[4px] border border-border px-4 py-2 text-[13px] font-medium text-foreground hover:bg-surface"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReferralSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="referral-resume"
                    className="block text-[11px] font-semibold uppercase tracking-[0.88px] text-foreground"
                  >
                    CV / Portfolio URL
                  </label>
                  <input
                    id="referral-resume"
                    type="url"
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="https://drive.google.com/... or portfolio"
                    className="mt-1.5 w-full rounded-[4px] border border-border bg-white px-3 py-2 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  />
                </div>
                <div>
                  <label
                    htmlFor="referral-note"
                    className="block text-[11px] font-semibold uppercase tracking-[0.88px] text-foreground"
                  >
                    Cover Note for {getPosterName(selectedJob.job.postedBy)}
                  </label>
                  <textarea
                    id="referral-note"
                    rows={4}
                    required
                    value={referralNote}
                    onChange={(e) => setReferralNote(e.target.value)}
                    placeholder="Share your batch, relevant systems/projects, and why you fit this role..."
                    className="mt-1.5 w-full rounded-[4px] border border-border bg-white px-3 py-2 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className="cursor-pointer rounded-[4px] border border-border px-4 py-2 text-[13px] font-medium text-muted hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
                  >
                    Send Referral Request →
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
