"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import type { PublicEventItem } from "@/lib/events";

export default function AdminEventsClient({
  initialEvents,
}: {
  initialEvents: PublicEventItem[];
}) {
  const [events, setEvents] = useState<PublicEventItem[]>(initialEvents);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState<"Reunion" | "Webinar" | "Talk" | "Meetup">("Meetup");
  const [host, setHost] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, date, time, location, type, host, excerpt, description }),
      });
      const data = (await res.json()) as {
        error?: string;
        event?: { id: string; slug: string; title: string };
      };
      if (!res.ok || !data.event) {
        setMsg({ ok: false, text: data.error ?? "Failed to create event." });
        return;
      }
      setEvents((prev) => [
        {
          id: data.event!.id,
          slug: data.event!.slug,
          title,
          date,
          time: time || null,
          location,
          city: null,
          type,
          excerpt,
          description: description || null,
          host: host || null,
          capacity: null,
          rsvpCount: 0,
        },
        ...prev,
      ]);
      setTitle("");
      setDate("");
      setTime("");
      setLocation("");
      setHost("");
      setExcerpt("");
      setDescription("");
      setMsg({ ok: true, text: `Published event /events/${data.event.slug}` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {msg && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`rounded-[4px] border p-3 text-sm ${
            msg.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {msg.text}
        </div>
      )}

      <form onSubmit={handleCreate} className="grid gap-4 rounded-[4px] border border-border bg-surface p-6 sm:grid-cols-2">
        <h2 className="font-serif text-2xl sm:col-span-2">Create Event</h2>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event title"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "Reunion" | "Webinar" | "Talk" | "Meetup")}
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="Meetup">Meetup</option>
          <option value="Reunion">Reunion</option>
          <option value="Webinar">Webinar</option>
          <option value="Talk">Talk</option>
        </select>
        <input
          type="text"
          required
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          placeholder="Time (e.g. 18:00 IST)"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={host}
          onChange={(e) => setHost(e.target.value)}
          placeholder="Host (e.g. Bengaluru Chapter)"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
        <textarea
          rows={2}
          required
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Short excerpt"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Full event agenda & details (optional)"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] bg-accent px-5 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {busy ? "Publishing..." : "+ Publish Event"}
          </button>
        </div>
      </form>

      <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
        {events.map((ev) => (
          <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <Link href={`/events/${ev.slug}`} className="font-serif text-xl hover:text-accent">
                {ev.title}
              </Link>
              <div className="font-mono text-xs text-muted">
                {ev.date} · {ev.type} · {ev.location}
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-brand uppercase">
              {ev.rsvpCount} RSVPs
            </span>
          </div>
        ))}
        {events.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">No published events yet.</p>
        )}
      </div>
    </div>
  );
}
