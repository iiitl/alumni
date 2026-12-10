"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicAlumnus } from "@/lib/alumni";
import { cohortLabel, currentPosition } from "@/lib/alumni-display";
import { AlumnusPhoto } from "@/components/AlumnusPhoto";

const DEGREE_ORDER = ["B.Tech", "M.Tech", "MBA", "M.Sc.", "PhD"];

const MAX_CITY_FILTERS = 8;

/** Skills shown on a card; search still looks at all of them. */
const MAX_SKILL_BADGES = 3;

const sortOptions = ["Batch (Newest)", "Batch (Oldest)", "Name (A–Z)"] as const;

type SortOption = (typeof sortOptions)[number];

type Option = { value: string; count: number };

const PAGE_SIZE = 12;

/** Page numbers to show: all of them when few, else first, last and the current page's neighbours. */
function getPageItems(current: number, total: number): (number | "gap")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

/** Distinct values with how often each occurs, most frequent first. */
function tally(values: (string | null)[]): Option[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

function rank(degree: string): number {
  const index = DEGREE_ORDER.indexOf(degree);
  return index === -1 ? DEGREE_ORDER.length : index;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Sort by batch year, alumni without one last. */
function byBatch(direction: 1 | -1) {
  return (a: PublicAlumnus, b: PublicAlumnus) => {
    if (a.batch === b.batch) return a.name.localeCompare(b.name);
    if (a.batch === null) return 1;
    if (b.batch === null) return -1;
    return direction * (a.batch - b.batch);
  };
}

export type DirectoryInitialFilters = {
  q?: string;
  degree?: string | null;
  batches?: string[];
  branches?: string[];
  cities?: string[];
  sort?: string | null;
  page?: number;
};

export default function DirectoryClient({
  alumni,
  isAuthenticated = false,
  initialFilters,
}: {
  alumni: PublicAlumnus[];
  isAuthenticated?: boolean;
  initialFilters?: DirectoryInitialFilters;
}) {
  const filters = useMemo(() => {
    const batches = tally(alumni.map((a) => (a.batch ? String(a.batch) : null)));
    return {
      degrees: tally(alumni.map((a) => a.degree)).sort(
        (a, b) => rank(a.value) - rank(b.value)
      ),
      batches: [...batches].sort((a, b) => Number(b.value) - Number(a.value)),
      branches: tally(alumni.map((a) => a.branch)),
      cities: tally(alumni.map((a) => a.city)),
    };
  }, [alumni]);

  const years = filters.batches.map((b) => Number(b.value));
  const census = [
    filters.cities.length > 0 &&
      plural(filters.cities.length, "CITY", "CITIES"),
    years.length > 0 &&
      `${plural(years.length, "BATCH", "BATCHES")} (${
        years.length > 1
          ? `${Math.min(...years)}–${Math.max(...years)}`
          : years[0]
      })`,
  ]
    .filter(Boolean)
    .join(" · ");

  const [searchQuery, setSearchQuery] = useState(initialFilters?.q ?? "");
  const [activeDegree, setActiveDegree] = useState<string | null>(
    initialFilters?.degree ?? null
  );
  const [selectedBatches, setSelectedBatches] = useState<string[]>(
    initialFilters?.batches ?? []
  );
  const [selectedBranches, setSelectedBranches] = useState<string[]>(
    initialFilters?.branches ?? []
  );
  const [selectedCities, setSelectedCities] = useState<string[]>(
    initialFilters?.cities ?? []
  );

  const initialSort: SortOption =
    initialFilters?.sort === "batch_asc"
      ? "Batch (Oldest)"
      : initialFilters?.sort === "name_asc"
        ? "Name (A–Z)"
        : "Batch (Newest)";
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(initialFilters?.page ?? 1);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (activeDegree) params.set("degree", activeDegree);
    if (selectedBatches.length > 0) params.set("batch", selectedBatches.join(","));
    if (selectedBranches.length > 0) params.set("branch", selectedBranches.join(","));
    if (selectedCities.length > 0) params.set("city", selectedCities.join(","));
    if (sortBy === "Batch (Oldest)") params.set("sort", "batch_asc");
    else if (sortBy === "Name (A–Z)") params.set("sort", "name_asc");
    if (currentPage > 1) params.set("page", String(currentPage));

    const qs = params.toString();
    const targetUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", targetUrl);
  }, [
    searchQuery,
    activeDegree,
    selectedBatches,
    selectedBranches,
    selectedCities,
    sortBy,
    currentPage,
  ]);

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
    setCurrentPage(1);
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  }

  function handleResetAll() {
    setSearchQuery("");
    setActiveDegree(null);
    setSelectedBatches([]);
    setSelectedBranches([]);
    setSelectedCities([]);
    setSortBy("Batch (Newest)");
    setCurrentPage(1);
  }

  const filteredEntries = useMemo(() => {
    let entries = alumni;

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      entries = entries.filter((a) =>
        [
          a.name,
          a.company,
          a.role,
          a.city,
          a.branch,
          a.degree,
          a.program,
          a.batch,
          a.headline,
          ...a.skills,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    if (activeDegree) {
      entries = entries.filter((a) => a.degree === activeDegree);
    }

    if (selectedBatches.length > 0) {
      entries = entries.filter(
        (a) => a.batch !== null && selectedBatches.includes(String(a.batch))
      );
    }

    if (selectedBranches.length > 0) {
      entries = entries.filter(
        (a) => a.branch !== null && selectedBranches.includes(a.branch)
      );
    }

    if (selectedCities.length > 0) {
      entries = entries.filter(
        (a) => a.city !== null && selectedCities.includes(a.city)
      );
    }

    if (sortBy === "Name (A–Z)") {
      return [...entries].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...entries].sort(byBatch(sortBy === "Batch (Oldest)" ? 1 : -1));
  }, [
    alumni,
    searchQuery,
    activeDegree,
    selectedBatches,
    selectedBranches,
    selectedCities,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEntries.length / PAGE_SIZE)
  );
  const displayedEntries = filteredEntries.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const pageItems = getPageItems(currentPage, totalPages);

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
                  {plural(alumni.length, "ALUMNUS", "ALUMNI")}
                </span>
                {census && (
                  <>
                    <span
                      className="text-[16px] font-normal leading-[24px] text-border"
                      aria-hidden="true"
                    >
                      /
                    </span>
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                      {census}
                    </span>
                  </>
                )}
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

              {filters.degrees.length > 0 && (
                <div className="flex items-center gap-[8px] overflow-x-auto pt-[12px]">
                  <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                    INDEX:
                  </span>
                  {filters.degrees.map(({ value, count }) => {
                    const isActive = activeDegree === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setCurrentPage(1);
                          setActiveDegree(isActive ? null : value);
                        }}
                        className={`shrink-0 cursor-pointer whitespace-nowrap rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          isActive
                            ? "border-accent bg-accent text-white"
                            : "border-border bg-surface text-foreground hover:border-foreground"
                        }`}
                      >
                        {value} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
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

              {/* Group 1: BATCH YEAR */}
              {filters.batches.length > 0 && (
                <div className="pt-[27px]">
                  <fieldset className="m-0 border-0 p-0">
                    <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                      BATCH YEAR
                    </legend>
                    <div className="space-y-[8px]">
                      {filters.batches.map(({ value, count }) => {
                        const id = `batch-${value}`;
                        const checked = selectedBatches.includes(value);
                        return (
                          <div
                            key={value}
                            className="flex items-center justify-between gap-[8px]"
                          >
                            <label
                              htmlFor={id}
                              className="flex cursor-pointer items-center gap-[10px]"
                            >
                              <input
                                id={id}
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleArrayValue(
                                    selectedBatches,
                                    setSelectedBatches,
                                    value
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
                                {value}
                              </span>
                            </label>
                            <span
                              className={`text-[11px] leading-[13.2px] tracking-[0.88px] ${
                                checked
                                  ? "font-medium text-foreground"
                                  : "font-semibold text-muted"
                              }`}
                            >
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              {/* Group 2: BRANCH (B.Tech) */}
              {filters.branches.length > 0 && (
                <div className="pt-[27px]">
                  <fieldset className="m-0 border-0 p-0">
                    <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                      B.TECH BRANCH
                    </legend>
                    <div className="flex flex-wrap gap-[6px]">
                      {filters.branches.map(({ value }) => {
                        const isActive = selectedBranches.includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() =>
                              toggleArrayValue(
                                selectedBranches,
                                setSelectedBranches,
                                value
                              )
                            }
                            className={`cursor-pointer rounded-[2px] border px-[11px] pt-[4px] pb-[5.19px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                              isActive
                                ? "border-accent bg-accent text-white"
                                : "border-border bg-surface text-foreground hover:border-foreground"
                            }`}
                          >
                            {value}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              {/* Group 3: PRIMARY HUB / CITY */}
              {filters.cities.length > 0 && (
                <div className="pt-[27px]">
                  <fieldset className="m-0 border-0 p-0">
                    <legend className="mb-[12px] p-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-muted">
                      PRIMARY HUB / CITY
                    </legend>
                    <div className="space-y-[8px]">
                      {filters.cities
                        .slice(0, MAX_CITY_FILTERS)
                        .map(({ value, count }, index) => {
                          // By position: cities can differ only in case.
                          const id = `city-${index}`;
                          const checked = selectedCities.includes(value);
                          return (
                            <div
                              key={value}
                              className="flex items-center justify-between gap-[8px]"
                            >
                              <label
                                htmlFor={id}
                                className="flex cursor-pointer items-center gap-[10px]"
                              >
                                <input
                                  id={id}
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleArrayValue(
                                      selectedCities,
                                      setSelectedCities,
                                      value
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
                                  {value}
                                </span>
                              </label>
                              <span
                                className={`text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                                  checked ? "text-foreground" : "text-muted"
                                }`}
                              >
                                {count}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </fieldset>
                </div>
              )}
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
                    Showing {filteredEntries.length} alumni matching current
                    filters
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
            {alumni.length === 0 ? (
              <div className="mb-[40px] flex flex-col items-center justify-center gap-3 rounded-[2px] border border-border bg-surface p-10 text-center">
                <p className="font-serif text-[22px] font-medium text-foreground">
                  The directory is being compiled.
                </p>
                <p className="text-[13px] text-muted">
                  Alumni profiles appear here as they are added.
                </p>
              </div>
            ) : displayedEntries.length === 0 ? (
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
                {displayedEntries.map((a) => {
                  const kicker = [cohortLabel(a), a.city]
                    .filter(Boolean)
                    .join(" · ");
                  const position = currentPosition(a);
                  return (
                    <article
                      key={a.id}
                      className="flex flex-col justify-between rounded-[2px] border border-border bg-background p-[21px]"
                    >
                      <div className="flex flex-col gap-[16px] pb-[16px]">
                        <div className="flex items-start gap-[16px]">
                          <div className="relative flex size-[80px] shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-border bg-surface">
                            <AlumnusPhoto
                              name={a.name}
                              photoUrl={a.photoUrl}
                              initialsClassName="font-serif text-[28px] font-medium text-muted"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            {kicker && (
                              <div className="pb-[4px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                                {kicker}
                              </div>
                            )}
                            <h2 className="truncate font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                              {a.name}
                            </h2>
                            {position && (
                              <p className="truncate pt-[2px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                                {position}
                              </p>
                            )}
                          </div>
                        </div>

                        {a.headline && (
                          <div className="border-t border-border-60 pt-[13px]">
                            <p className="line-clamp-2 text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                              {a.headline}
                            </p>
                          </div>
                        )}
                      </div>

                      {(a.skills.length > 0 || a.linkedinUrl || a.contactEmail || a.openToMentorship || !isAuthenticated) && (
                        <div className="flex flex-wrap items-center justify-between gap-[8px] border-t border-border pt-[12px]">
                          <div className="flex flex-wrap items-center gap-[6px]">
                            {a.skills.slice(0, MAX_SKILL_BADGES).map((skill) => (
                              <span
                                key={skill}
                                className="rounded-[2px] border border-border bg-surface px-[7px] pt-[2px] pb-[3.19px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted"
                              >
                                {skill}
                              </span>
                            ))}
                            {a.contactEmail && (
                              <span className="rounded-[2px] border border-border bg-background px-[7px] py-[2px] font-mono text-[10px] text-brand">
                                {a.contactEmail}
                              </span>
                            )}
                            {a.rollNumber && (
                              <span className="rounded-[2px] border border-border bg-background px-[7px] py-[2px] font-mono text-[10px] text-muted">
                                {a.rollNumber}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {a.openToMentorship && a.userId && (
                              <Link
                                href={`/mentorship?mentor=${a.userId}`}
                                className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-brand transition-colors hover:underline"
                              >
                                MENTOR →
                              </Link>
                            )}
                            {a.linkedinUrl ? (
                              <a
                                href={a.linkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${a.name} on LinkedIn (opens in a new tab)`}
                                className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-foreground transition-colors hover:text-accent"
                              >
                                LINKEDIN ↗
                              </a>
                            ) : !isAuthenticated ? (
                              <Link
                                href="/login"
                                className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.6px] text-muted transition-colors hover:text-accent"
                              >
                                SIGN IN FOR CONTACT
                              </Link>
                            ) : null}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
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
                  {pageItems.map((item, idx) =>
                    item === "gap" ? (
                      <span
                        key={`gap-${idx}`}
                        className="px-[4px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted"
                      >
                        ···
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-current={currentPage === item ? "page" : undefined}
                        onClick={() => handlePageChange(item)}
                        className={`flex size-[28px] cursor-pointer items-center justify-center rounded-[2px] text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] ${
                          currentPage === item
                            ? "bg-foreground text-white"
                            : "text-muted hover:bg-surface"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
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
                  The directory lists alumni who agreed to be included through
                  the alumni form, with details from their public LinkedIn
                  profiles.
                </p>
                <span className="shrink-0 text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                  OPT-IN
                  <br />
                  REGISTER
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
