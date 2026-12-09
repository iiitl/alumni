"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AlumnusItem } from "@/lib/data";

const quickCategories = [
  "FOUNDERS (48)",
  "RESEARCHERS (72)",
  "PRODUCT & DESIGN (110)",
  "DEEP TECH / AI (184)",
];

const availabilityFilters = [
  {
    id: "avail-mentor",
    label: "Open to mentor",
    defaultChecked: true,
    hasActiveDot: true,
  },
  {
    id: "avail-hiring",
    label: "Hiring / Direct referrals",
    defaultChecked: false,
    hasActiveDot: false,
  },
  {
    id: "avail-angel",
    label: "Angel investing / Advising",
    defaultChecked: false,
    hasActiveDot: false,
  },
];

const batchFilters = [
  {
    id: "batch-2024-2025",
    label: "2024–2025 (Foundational)",
    count: "310",
    defaultChecked: false,
    minYear: 2024,
    maxYear: 2025,
  },
  {
    id: "batch-2022-2023",
    label: "2022–2023",
    count: "280",
    defaultChecked: true,
    minYear: 2022,
    maxYear: 2023,
  },
  {
    id: "batch-2020-2021",
    label: "2020–2021",
    count: "265",
    defaultChecked: true,
    minYear: 2020,
    maxYear: 2021,
  },
  {
    id: "batch-2018-2019",
    label: "2018–2019",
    count: "210",
    defaultChecked: false,
    minYear: 2018,
    maxYear: 2019,
  },
  {
    id: "batch-2015-2017",
    label: "2015–2017 (Founding)",
    count: "175",
    defaultChecked: false,
    minYear: 2015,
    maxYear: 2017,
  },
];

const branchFilters = [
  { label: "CSE", active: true },
  { label: "IT", active: false },
  { label: "CSAI", active: false },
  { label: "CSB", active: false },
  { label: "ECE", active: false },
];

const cityFilters = [
  {
    id: "city-blr",
    label: "Bengaluru, IN",
    count: "320",
    defaultChecked: true,
    match: "Bengaluru",
  },
  {
    id: "city-sf",
    label: "SF Bay Area",
    count: "140",
    defaultChecked: false,
    match: "San Francisco",
  },
  {
    id: "city-ncr",
    label: "Delhi NCR",
    count: "185",
    defaultChecked: false,
    match: "Delhi",
  },
  {
    id: "city-hyd",
    label: "Hyderabad",
    count: "115",
    defaultChecked: false,
    match: "Hyderabad",
  },
  {
    id: "city-zurich",
    label: "Zurich & Europe",
    count: "65",
    defaultChecked: false,
    match: "Zurich",
  },
  {
    id: "city-remote",
    label: "Remote",
    count: "190",
    defaultChecked: false,
    match: "Remote",
  },
];

const domainTags = [
  "Distributed Systems",
  "AI & ML",
  "Founders",
  "Product Engineering",
  "Bioinformatics",
  "Autonomous Systems",
];

const cardPresentations = [
  {
    avatar: "/figma/aarav-mehta.png",
    status: "OPEN TO MENTOR & HIRING",
    dotClass: "bg-status-active",
    statusTextClass: "text-brand",
    bio: "Founding cohort. Scaling low-latency state synchronizers and database internals. Ex-Goldman Sachs technology fellow.",
    tags: ["#Rust", "#Fintech", "#Consensus"],
    domains: ["Distributed Systems", "AI & ML"],
  },
  {
    avatar: "/figma/ananya-sharma.png",
    status: "OPEN TO MENTOR",
    dotClass: "bg-status-active",
    statusTextClass: "text-brand",
    bio: "Architecting collaborative canvas paradigms and design systems. Former design lead at Axios Technical Society.",
    tags: ["#DesignSystems", "#UX"],
    domains: ["Product Engineering"],
  },
  {
    avatar: "/figma/rohan-varma.png",
    status: "RESEARCH ADVISEMENT",
    dotClass: "bg-[#3e6373]",
    statusTextClass: "text-muted",
    bio: "Focus on geometric deep learning, Riemannian optimization, and autonomous drone path synthesis. Ph.D. EPFL '24.",
    tags: ["#GraphNN", "#Robotics"],
    domains: ["AI & ML", "Autonomous Systems"],
  },
  {
    avatar: "/figma/pooja-nambiar.png",
    status: "OPEN TO MENTOR",
    dotClass: "bg-status-active",
    statusTextClass: "text-brand",
    bio: "Leading financial infrastructure routing layers handling 40M+ daily events. Advisory on cloud architectures.",
    tags: ["#DistributedSystems", "#Go"],
    domains: ["Founders", "Distributed Systems"],
  },
  {
    avatar: "/figma/directory/varun-khare.png",
    status: "HIRING & ANGEL",
    dotClass: "bg-accent",
    statusTextClass: "text-accent",
    bio: "Building generative developer platforms for automated compiler verification. Active angel investor in dev tools.",
    tags: ["#Founders", "#Compilers"],
    domains: ["Founders", "Product Engineering"],
  },
  {
    avatar: "/figma/directory/meera-iyer.png",
    status: "OPEN TO MENTOR",
    dotClass: "bg-status-active",
    statusTextClass: "text-brand",
    bio: "Working on Borg substrate orchestration and low-power hardware acceleration for large tensor operations.",
    tags: ["#Hardware", "#Kernels"],
    domains: ["Distributed Systems", "AI & ML"],
  },
  {
    avatar: "/figma/directory/siddharth-rao.png",
    status: "RESEARCH MENTOR",
    dotClass: "bg-[#3e6373]",
    statusTextClass: "text-muted",
    bio: "Investigating safety guarantees in multi-agent reinforcement learning environments. Former Axios ML lead.",
    tags: ["#RL", "#AI-Safety"],
    domains: ["AI & ML", "Autonomous Systems"],
  },
  {
    avatar: "/figma/directory/pooja-nambiar.png",
    status: "OPEN TO MENTOR",
    dotClass: "bg-status-active",
    statusTextClass: "text-brand",
    bio: "Working on real-time geospatial marketplace dynamics and fulfillment matchmaking engines. ACM ICPC Regionals alumni.",
    tags: ["#Geospatial", "#Algorithmic"],
    domains: ["Product Engineering", "Bioinformatics"],
  },
];

const sortOptions = [
  "Recently active",
  "Name (A–Z)",
  "Batch (Newest)",
  "Batch (Oldest)",
] as const;

type SortOption = (typeof sortOptions)[number];

export default function DirectoryClient({
  alumni,
}: {
  alumni: AlumnusItem[];
}) {
  const baseDirectory = useMemo(
    () =>
      alumni.map((alumnus, idx) => ({
        alumnus,
        meta: cardPresentations[idx % cardPresentations.length],
        id: `${alumnus.name}-${idx}`,
      })),
    [alumni]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([
    "avail-mentor",
  ]);
  const [selectedBatches, setSelectedBatches] = useState<string[]>([
    "batch-2022-2023",
    "batch-2020-2021",
  ]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>(["CSE"]);
  const [selectedCities, setSelectedCities] = useState<string[]>(["city-blr"]);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [hasInteractedWithFilters, setHasInteractedWithFilters] =
    useState(false);
  const [sidebarFiltersTouched, setSidebarFiltersTouched] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>("Recently active");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSortMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(e.target as Node)
      ) {
        setSortMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  function toggleArrayValue(
    list: string[],
    setter: (next: string[]) => void,
    value: string
  ) {
    setHasInteractedWithFilters(true);
    setSidebarFiltersTouched(true);
    setCurrentPage(1);
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  }

  function handleResetAll() {
    setSearchQuery("");
    setActiveCategory(null);
    setSelectedAvailability([]);
    setSelectedBatches([]);
    setSelectedBranches([]);
    setSelectedCities([]);
    setSelectedDomains([]);
    setSortBy("Recently active");
    setCurrentPage(1);
    setHasInteractedWithFilters(true);
    setSidebarFiltersTouched(true);
  }

  const filteredEntries = useMemo(() => {
    let entries = baseDirectory;

    if (hasInteractedWithFilters) {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        entries = entries.filter(({ alumnus, meta }) =>
          [
            alumnus.name,
            alumnus.company,
            alumnus.role,
            alumnus.city,
            alumnus.branch,
            alumnus.batch,
            meta.bio,
            ...meta.tags,
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)
        );
      }

      if (activeCategory) {
        entries = entries.filter(({ alumnus, meta }) => {
          const text =
            `${alumnus.role} ${meta.bio} ${meta.tags.join(" ")}`.toLowerCase();
          if (activeCategory.startsWith("FOUNDERS"))
            return (
              text.includes("founder") ||
              text.includes("cto") ||
              text.includes("angel")
            );
          if (activeCategory.startsWith("RESEARCHERS"))
            return (
              text.includes("phd") ||
              text.includes("research") ||
              text.includes("ml")
            );
          if (activeCategory.startsWith("PRODUCT"))
            return text.includes("product") || text.includes("design");
          if (activeCategory.startsWith("DEEP TECH"))
            return (
              text.includes("ai") ||
              text.includes("learning") ||
              text.includes("systems")
            );
          return true;
        });
      }

      if (sidebarFiltersTouched && selectedAvailability.length > 0) {
        entries = entries.filter(({ meta }) => {
          const s = meta.status.toUpperCase();
          return selectedAvailability.some((id) => {
            if (id === "avail-mentor") return s.includes("MENTOR");
            if (id === "avail-hiring") return s.includes("HIRING");
            if (id === "avail-angel")
              return s.includes("ANGEL") || s.includes("ADVISEMENT");
            return false;
          });
        });
      }

      if (sidebarFiltersTouched && selectedBatches.length > 0) {
        entries = entries.filter(({ alumnus }) => {
          const yr = Number.parseInt(alumnus.batch, 10);
          return selectedBatches.some((id) => {
            const match = batchFilters.find((b) => b.id === id);
            return match ? yr >= match.minYear && yr <= match.maxYear : false;
          });
        });
      }

      if (sidebarFiltersTouched && selectedBranches.length > 0) {
        entries = entries.filter(({ alumnus }) =>
          selectedBranches.includes(alumnus.branch)
        );
      }

      if (sidebarFiltersTouched && selectedCities.length > 0) {
        entries = entries.filter(({ alumnus }) =>
          selectedCities.some((id) => {
            const city = cityFilters.find((c) => c.id === id);
            return city
              ? alumnus.city.toLowerCase().includes(city.match.toLowerCase())
              : false;
          })
        );
      }

      if (sidebarFiltersTouched && selectedDomains.length > 0) {
        entries = entries.filter(({ meta }) =>
          selectedDomains.some((dom) => meta.domains.includes(dom))
        );
      }
    }

    if (sortBy === "Name (A–Z)") {
      return [...entries].sort((a, b) =>
        a.alumnus.name.localeCompare(b.alumnus.name)
      );
    }
    if (sortBy === "Batch (Newest)") {
      return [...entries].sort(
        (a, b) =>
          Number.parseInt(b.alumnus.batch, 10) -
          Number.parseInt(a.alumnus.batch, 10)
      );
    }
    if (sortBy === "Batch (Oldest)") {
      return [...entries].sort(
        (a, b) =>
          Number.parseInt(a.alumnus.batch, 10) -
          Number.parseInt(b.alumnus.batch, 10)
      );
    }
    return entries;
  }, [
    baseDirectory,
    hasInteractedWithFilters,
    sidebarFiltersTouched,
    searchQuery,
    activeCategory,
    selectedAvailability,
    selectedBatches,
    selectedBranches,
    selectedCities,
    selectedDomains,
    sortBy,
  ]);

  const totalPages = hasInteractedWithFilters
    ? Math.max(1, Math.ceil(filteredEntries.length / 12))
    : 18;
  const displayedEntries = useMemo(() => {
    if (!hasInteractedWithFilters && currentPage > 1 && filteredEntries.length > 0) {
      const offset = ((currentPage - 1) * 4) % filteredEntries.length;
      return [
        ...filteredEntries.slice(offset),
        ...filteredEntries.slice(0, offset),
      ];
    }
    return filteredEntries;
  }, [filteredEntries, hasInteractedWithFilters, currentPage]);

  function handlePageChange(nextPage: number) {
    setCurrentPage(nextPage);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="bg-background text-foreground">
      {/* SECTION 1: COMPACT PAGE HEADER & SEARCH BAR */}
      <section className="border-b border-border bg-background px-6 pt-[40px] pb-[41px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px]">
          <div className="grid grid-cols-1 items-end gap-[32px] lg:grid-cols-12">
            {/* Left: Broadside Typography & Census Kicker */}
            <div className="flex flex-col lg:col-span-6">
              <div className="flex items-center gap-[8px]">
                <span
                  className="size-[6px] shrink-0 bg-accent"
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  ARCHIVE INDEX · VOL. 2026 / 01
                </span>
              </div>

              <h1 className="pt-[10px] font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
                Alumni Directory
              </h1>

              <div className="flex flex-wrap items-center gap-[8px] pt-[14px]">
                <span className="rounded-[2px] border border-border bg-surface px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-foreground">
                  1,240+ VERIFIED GRADUATES
                </span>
                <span
                  className="text-[16px] font-normal leading-[24px] text-border"
                  aria-hidden="true"
                >
                  /
                </span>
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  18 CITIES · 6 BATCHES (2015–2025)
                </span>
              </div>
            </div>

            {/* Right: Editorial Search Bar & Quick Categories */}
            <div className="flex flex-col lg:col-span-6">
              <div className="relative flex w-full items-center">
                <label htmlFor="directory-search" className="sr-only">
                  Search alumni by name, company, skill, or city
                </label>
                <span className="pointer-events-none absolute left-[14px] flex size-[20px] items-center justify-center">
                  <Image
                    src="/figma/directory/icon-search.svg"
                    alt=""
                    width={15}
                    height={15}
                    className="size-[15px]"
                  />
                </span>
                <input
                  ref={searchInputRef}
                  id="directory-search"
                  name="q"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setHasInteractedWithFilters(true);
                    setCurrentPage(1);
                    setSearchQuery(e.target.value);
                  }}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Search by name, company, skill, or city..."
                  className="w-full rounded-[4px] border border-border bg-[#edeae1]/80 pt-[12px] pr-[81px] pb-[13.25px] pl-[41px] text-[15px] font-normal text-foreground shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-[12px] rounded-[2px] border border-border bg-background px-[7px] pt-[2px] pb-[3.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted"
                >
                  ⌘K
                </span>
              </div>

              <div className="flex items-center gap-[8px] overflow-x-auto pt-[12px]">
                <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                  INDEX:
                </span>
                {quickCategories.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setHasInteractedWithFilters(true);
                        setCurrentPage(1);
                        setActiveCategory(isActive ? null : cat);
                      }}
                      className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isActive
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-surface text-foreground hover:border-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: MAIN DIRECTORY TWO-COLUMN BROADSHEET LAYOUT */}
      <section className="mx-auto max-w-[1280px]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          {/* LEFT COLUMN — STICKY INDEPENDENTLY SCROLLABLE FILTER SIDEBAR (3 cols) */}
          <aside
            aria-label="Directory filters"
            className="border-b border-border bg-background px-6 pt-[32px] pb-[40px] lg:col-span-3 lg:border-r lg:border-b-0 lg:p-0"
          >
            <div className="lg:sticky lg:top-[65px] lg:max-h-[calc(100dvh-65px)] lg:overflow-y-auto lg:overscroll-contain lg:pt-[32px] lg:pr-[25px] lg:pb-[40px] lg:pl-[24px]">
              {/* Filters Header & Reset */}
              <div className="flex items-center justify-between border-b border-border pb-[13px]">
                <div className="flex items-center gap-[8px]">
                  <Image
                    src="/figma/directory/icon-filter.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="size-[16px] shrink-0"
                  />
                  <span className="text-[11px] font-bold uppercase leading-[13.2px] tracking-[1.1px] text-foreground">
                    FILTERS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="cursor-pointer text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  RESET ALL
                </button>
              </div>

              {/* Group 1: AVAILABILITY */}
              <div className="pt-[27px]">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    AVAILABILITY
                  </legend>
                  <div className="space-y-[8px]">
                    {availabilityFilters.map((item) => {
                      const checked = selectedAvailability.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          htmlFor={item.id}
                          className="flex cursor-pointer items-center gap-[10px]"
                        >
                          <input
                            id={item.id}
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleArrayValue(
                                selectedAvailability,
                                setSelectedAvailability,
                                item.id
                              )
                            }
                            className="size-[16px] shrink-0 cursor-pointer rounded-[2.5px] border border-[#767676] bg-white accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                          />
                          <span className="flex items-center gap-[6px]">
                            {item.hasActiveDot && (
                              <span
                                className="size-[8px] shrink-0 rounded-[12px] bg-status-active"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={`text-[13px] leading-[18.85px] tracking-[0.065px] ${
                                checked
                                  ? "font-normal text-foreground"
                                  : "font-normal text-muted"
                              }`}
                            >
                              {item.label}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Group 2: BATCH YEAR */}
              <div className="pt-[27px]">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    BATCH YEAR
                  </legend>
                  <div className="space-y-[8px]">
                    {batchFilters.map((item) => {
                      const checked = selectedBatches.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-[8px]"
                        >
                          <label
                            htmlFor={item.id}
                            className="flex cursor-pointer items-center gap-[10px]"
                          >
                            <input
                              id={item.id}
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                toggleArrayValue(
                                  selectedBatches,
                                  setSelectedBatches,
                                  item.id
                                )
                              }
                              className="size-[16px] shrink-0 cursor-pointer rounded-[2.5px] border border-[#767676] bg-white accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            />
                            <span
                              className={`text-[13px] leading-[18.85px] tracking-[0.065px] ${
                                checked
                                  ? "font-medium text-foreground"
                                  : "font-normal text-muted"
                              }`}
                            >
                              {item.label}
                            </span>
                          </label>
                          <span
                            className={`text-[11px] leading-[13.2px] tracking-[0.88px] ${
                              checked
                                ? "font-medium text-foreground"
                                : "font-semibold text-muted"
                            }`}
                          >
                            {item.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Group 3: BRANCH / DEGREE */}
              <div className="pt-[27px]">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    BRANCH / DEGREE
                  </legend>
                  <div className="flex flex-wrap gap-[6px]">
                    {branchFilters.map((b) => {
                      const isActive = selectedBranches.includes(b.label);
                      return (
                        <button
                          key={b.label}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            toggleArrayValue(
                              selectedBranches,
                              setSelectedBranches,
                              b.label
                            )
                          }
                          className={`cursor-pointer rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                            isActive
                              ? "border-accent bg-accent text-white"
                              : "border-border bg-surface text-foreground hover:border-foreground"
                          }`}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Group 4: PRIMARY HUB / CITY */}
              <div className="pt-[27px]">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    PRIMARY HUB / CITY
                  </legend>
                  <div className="space-y-[8px]">
                    {cityFilters.map((item) => {
                      const checked = selectedCities.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-[8px]"
                        >
                          <label
                            htmlFor={item.id}
                            className="flex cursor-pointer items-center gap-[10px]"
                          >
                            <input
                              id={item.id}
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                toggleArrayValue(
                                  selectedCities,
                                  setSelectedCities,
                                  item.id
                                )
                              }
                              className="size-[16px] shrink-0 cursor-pointer rounded-[2.5px] border border-[#767676] bg-white accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            />
                            <span
                              className={`text-[13px] leading-[18.85px] tracking-[0.065px] ${
                                checked
                                  ? "font-medium text-foreground"
                                  : "font-normal text-muted"
                              }`}
                            >
                              {item.label}
                            </span>
                          </label>
                          <span
                            className={`text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                              checked ? "text-foreground" : "text-muted"
                            }`}
                          >
                            {item.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Group 5: DOMAIN & PRACTICE */}
              <div className="pt-[35px]">
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    DOMAIN &amp; PRACTICE
                  </legend>
                  <div className="flex flex-wrap gap-[6px]">
                    {domainTags.map((tag) => {
                      const isActive = selectedDomains.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            toggleArrayValue(
                              selectedDomains,
                              setSelectedDomains,
                              tag
                            )
                          }
                          className={`cursor-pointer rounded-[2px] border px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                            isActive
                              ? "border-accent bg-accent text-white"
                              : "border-border bg-surface text-foreground hover:border-foreground"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN — MAIN DIRECTORY RESULTS & CONTROLS (9 cols) */}
          <div
            ref={resultsTopRef}
            className="scroll-mt-[65px] bg-background px-6 py-[32px] lg:col-span-9 lg:px-[40px]"
          >
            {/* Control Bar */}
            <div className="pb-[24px]">
              <div className="flex flex-wrap items-center justify-between gap-[16px] border-b border-border pb-[17px]">
                <div className="flex flex-wrap items-center gap-[8px]">
                  <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    INDEX DISPATCH:
                  </span>
                  <span className="text-[13px] font-medium leading-[18.85px] tracking-[0.065px] text-foreground">
                    {hasInteractedWithFilters
                      ? `Showing ${displayedEntries.length} alumni matching current filters`
                      : "Showing 420 alumni matching current filters"}
                  </span>
                </div>

                <div className="flex items-center gap-[16px]">
                  <div
                    ref={sortDropdownRef}
                    className="relative flex items-center gap-[6px]"
                  >
                    <span className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                      Sort by:
                    </span>
                    <button
                      type="button"
                      aria-expanded={sortMenuOpen}
                      aria-haspopup="listbox"
                      onClick={() => setSortMenuOpen((prev) => !prev)}
                      className="inline-flex cursor-pointer items-center gap-[4px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span>{sortBy}</span>
                      <Image
                        src="/figma/directory/icon-chevron-down.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="size-[16px]"
                      />
                    </button>

                    {sortMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Sort directory"
                        className="absolute top-full right-0 z-30 mt-2 min-w-[176px] rounded-[2px] border border-border bg-background py-1 shadow-md"
                      >
                        {sortOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            role="option"
                            aria-selected={sortBy === option}
                            onClick={() => {
                              setSortBy(option);
                              setSortMenuOpen(false);
                            }}
                            className={`block w-full cursor-pointer px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-surface ${
                              sortBy === option
                                ? "font-semibold text-accent"
                                : "text-foreground"
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <span
                    className="h-[16px] w-px bg-border"
                    aria-hidden="true"
                  />

                  <div
                    role="group"
                    aria-label="View mode"
                    className="flex items-center rounded-[2px] border border-border bg-surface p-[3px]"
                  >
                    <button
                      type="button"
                      aria-label="Grid view"
                      aria-pressed={viewMode === "grid"}
                      onClick={() => setViewMode("grid")}
                      className={`cursor-pointer rounded-[2px] p-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        viewMode === "grid"
                          ? "bg-background drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
                          : ""
                      }`}
                    >
                      <Image
                        src="/figma/directory/icon-grid.svg"
                        alt=""
                        width={18}
                        height={18}
                        className="size-[18px]"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label="List view"
                      aria-pressed={viewMode === "list"}
                      onClick={() => setViewMode("list")}
                      className={`cursor-pointer rounded-[2px] p-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        viewMode === "list"
                          ? "bg-background drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
                          : ""
                      }`}
                    >
                      <Image
                        src="/figma/directory/icon-list.svg"
                        alt=""
                        width={18}
                        height={18}
                        className="size-[18px]"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Directory Grid / List */}
            {displayedEntries.length === 0 ? (
              <div className="mb-[40px] flex flex-col items-center justify-center gap-3 rounded-[2px] border border-border bg-surface p-10 text-center">
                <p className="font-serif text-[22px] font-medium text-foreground">
                  No alumni records match those filters.
                </p>
                <p className="text-[13px] text-muted">
                  Try clearing a filter pill or broadening your search term.
                </p>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="cursor-pointer rounded-[2px] border border-border bg-background px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.88px] text-accent hover:border-foreground"
                >
                  RESET ALL FILTERS
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-[20px] pb-[40px] ${
                  viewMode === "grid" ? "md:grid-cols-2" : ""
                }`}
              >
                {displayedEntries.map(({ alumnus: a, meta, id }, i) => (
                  <article
                    key={id}
                    className="flex flex-col justify-between rounded-[2px] border border-border bg-background p-[21px]"
                  >
                    <div className="flex flex-col gap-[16px] pb-[16px]">
                      <div className="flex items-start gap-[16px]">
                        <div className="relative size-[80px] shrink-0 overflow-hidden rounded-[2px] border border-border bg-surface">
                          <Image
                            src={meta.avatar}
                            alt={a.name}
                            fill
                            priority={i < 4}
                            sizes="80px"
                            className="object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-white mix-blend-saturation"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="pb-[4px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                            ’{a.batch.slice(-2)} {a.branch} ·{" "}
                            {a.city.toUpperCase()}
                          </div>
                          <h2 className="truncate font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                            {a.name}
                          </h2>
                          <p className="truncate pt-[2px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                            {a.role} @ {a.company}
                          </p>
                          <div className="flex items-center gap-[6px] pt-[8px]">
                            <span
                              className={`size-[6px] shrink-0 rounded-[12px] ${meta.dotClass}`}
                              aria-hidden="true"
                            />
                            <span
                              className={`text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${meta.statusTextClass}`}
                            >
                              {meta.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-border-60 pt-[13px]">
                        <p className="line-clamp-2 text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                          {meta.bio}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-[8px] border-t border-border pt-[12px]">
                      <div className="flex flex-wrap items-center gap-[6px]">
                        {meta.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[2px] border border-border bg-surface px-[7px] pt-[2px] pb-[3.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <Link
                        href="/login"
                        className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground transition-colors hover:text-accent"
                      >
                        PROFILE →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination & Archive Ledger Footer */}
            <div className="flex flex-wrap items-center justify-between gap-[16px] border-t border-border pt-[25px]">
              <div className="flex items-center gap-[16px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                  ARCHIVE FOLIO:
                </span>
                <span className="text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground">
                  Page {String(currentPage).padStart(2, "0")} of{" "}
                  {String(totalPages).padStart(2, "0")}
                </span>
              </div>

              <div className="flex items-center gap-[8px]">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  className={`rounded-[2px] border border-border px-[15px] py-[7px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] transition-colors ${
                    currentPage <= 1
                      ? "cursor-not-allowed bg-surface text-muted"
                      : "cursor-pointer bg-background text-foreground hover:bg-surface"
                  }`}
                >
                  ← Previous
                </button>
                <div className="flex items-center gap-[4px] px-[4px]">
                  {[1, 2, 3].map((pageNum) => {
                    const isDisabled = hasInteractedWithFilters && pageNum > totalPages;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        disabled={isDisabled}
                        aria-current={currentPage === pageNum ? "page" : undefined}
                        onClick={() => handlePageChange(pageNum)}
                        className={`flex size-[28px] items-center justify-center rounded-[2px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                          currentPage === pageNum
                            ? "cursor-pointer bg-foreground text-white"
                            : isDisabled
                              ? "cursor-not-allowed text-muted/40"
                              : "cursor-pointer text-muted hover:bg-surface"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <span className="px-[4px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
                    ···
                  </span>
                  <button
                    type="button"
                    disabled={hasInteractedWithFilters && totalPages < 18}
                    aria-current={currentPage === 18 ? "page" : undefined}
                    onClick={() => handlePageChange(18)}
                    className={`flex size-[28px] items-center justify-center rounded-[2px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                      currentPage === 18
                        ? "cursor-pointer bg-foreground text-white"
                        : hasInteractedWithFilters && totalPages < 18
                          ? "cursor-not-allowed text-muted/40"
                          : "cursor-pointer text-muted hover:bg-surface"
                    }`}
                  >
                    18
                  </button>
                </div>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    handlePageChange(Math.min(totalPages, currentPage + 1))
                  }
                  className={`rounded-[2px] border border-border px-[15px] py-[7px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] transition-colors ${
                    currentPage >= totalPages
                      ? "cursor-not-allowed bg-surface text-muted"
                      : "cursor-pointer bg-background text-foreground hover:bg-surface"
                  }`}
                >
                  Next →
                </button>
              </div>
            </div>

            {/* Editorial Archival Note */}
            <div className="pt-[32px]">
              <div className="flex flex-col justify-between gap-[16px] border-t border-border-40 pt-[17px] sm:flex-row sm:items-center">
                <p className="max-w-[749px] text-[13px] italic font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  Ledger records are synchronised bi-weekly through the IIIT
                  Lucknow Registrar and Student Technical Council verification
                  vaults.
                </p>
                <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                  VERIFIED
                  <br />
                  REPOSITORY
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
