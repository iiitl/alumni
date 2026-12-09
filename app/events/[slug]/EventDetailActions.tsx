"use client";

import { useState } from "react";

export default function EventDetailActions({
  title,
  date,
  location,
  excerpt,
}: {
  title: string;
  date: string;
  location: string;
  excerpt: string;
}) {
  const [rsvped, setRsvped] = useState(false);
  const [calendarSaved, setCalendarSaved] = useState(false);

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
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-pressed={rsvped}
        onClick={() => setRsvped((prev) => !prev)}
        className="inline-flex h-11 cursor-pointer items-center rounded-md bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-700"
      >
        {rsvped ? "RSVP Confirmed ✓" : "RSVP"}
      </button>
      <button
        type="button"
        onClick={handleAddToCalendar}
        className="inline-flex h-11 cursor-pointer items-center rounded-md border border-border bg-background px-6 text-sm font-semibold hover:border-brand hover:text-brand"
      >
        {calendarSaved ? "Calendar File Downloaded ✓" : "Add to calendar"}
      </button>
    </div>
  );
}
