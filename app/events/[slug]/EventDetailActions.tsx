"use client";

import Link from "next/link";
import { useState } from "react";

export default function EventDetailActions({
  slug,
  title,
  date,
  location,
  excerpt,
  initialRsvped,
  initialCount,
  isAuthenticated,
}: {
  slug: string;
  title: string;
  date: string;
  location: string;
  excerpt: string;
  initialRsvped: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}) {
  const [rsvped, setRsvped] = useState(initialRsvped);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calendarSaved, setCalendarSaved] = useState(false);

  async function handleRsvp() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${slug}/rsvp`, { method: "POST" });
      const data = (await res.json()) as {
        error?: string;
        rsvped?: boolean;
        rsvpCount?: number;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to update RSVP.");
        return;
      }
      setRsvped(Boolean(data.rsvped));
      if (typeof data.rsvpCount === "number") setCount(data.rsvpCount);
    } finally {
      setBusy(false);
    }
  }

  function handleAddToCalendar() {
    const compactDate = date.replaceAll("-", "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//IIITL Alumni//Events//EN",
      "BEGIN:VEVENT",
      `DTSTART;VALUE=DATE:${compactDate}`,
      `SUMMARY:${title}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${excerpt}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setCalendarSaved(true);
  }

  return (
    <div className="mt-8 space-y-3">
      {error && (
        <p role="alert" className="rounded-[4px] border border-accent/30 bg-accent/10 p-3 text-sm text-accent">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isAuthenticated ? (
          <button
            type="button"
            disabled={busy}
            aria-pressed={rsvped}
            onClick={handleRsvp}
            className={`inline-flex h-11 cursor-pointer items-center rounded-md px-6 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
              rsvped ? "bg-status-active" : "bg-brand hover:bg-brand-700"
            }`}
          >
            {rsvped ? `RSVP Confirmed (${count} going) ✓` : `RSVP (${count} going)`}
          </button>
        ) : (
          <Link
            href={`/login?next=/events/${slug}`}
            className="inline-flex h-11 items-center rounded-md bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Sign in to RSVP ({count} going) →
          </Link>
        )}

        <button
          type="button"
          onClick={handleAddToCalendar}
          className="inline-flex h-11 cursor-pointer items-center rounded-md border border-border bg-background px-6 text-sm font-semibold hover:border-brand hover:text-brand"
        >
          {calendarSaved ? "Calendar File Downloaded ✓" : "Add to calendar"}
        </button>
      </div>
    </div>
  );
}
