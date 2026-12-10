"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { UserVerificationStatus } from "@/models/User";

export default function FacultyDashboardClient({
  isVerified,
  initialVerificationStatus,
  initialDepartment,
  initialDesignation,
  initialNote,
}: {
  isVerified: boolean;
  initialVerificationStatus: UserVerificationStatus;
  initialDepartment: string;
  initialDesignation: string;
  initialNote: string;
}) {
  const router = useRouter();

  // Event publishing state (for verified faculty / admins)
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("17:00 IST");
  const [location, setLocation] = useState("IIIT Lucknow Campus, Chak Ganjaria");
  const [type, setType] = useState<"Talk" | "Webinar" | "Reunion" | "Meetup">("Talk");
  const [excerpt, setExcerpt] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Faculty verification request state
  const [verificationStatus, setVerificationStatus] = useState<UserVerificationStatus>(
    initialVerificationStatus
  );
  const [department, setDepartment] = useState(initialDepartment);
  const [designation, setDesignation] = useState(initialDesignation);
  const [note, setNote] = useState(initialNote);

  async function handleRequestVerification(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/verification/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department, designation, note }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Failed to submit verification request." });
        return;
      }
      setVerificationStatus("pending");
      setStatus({
        ok: true,
        text: "Verification request submitted to administrators for approval.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishEvent(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, date, time, location, type, excerpt }),
      });
      const data = (await res.json()) as { error?: string; event?: { slug: string } };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Failed to publish event." });
        return;
      }
      setTitle("");
      setDate("");
      setExcerpt("");
      setStatus({
        ok: true,
        text: `Campus event published at /events/${data.event?.slug ?? ""}`,
      });
    } finally {
      setBusy(false);
    }
  }

  if (!isVerified) {
    return (
      <section
        id="faculty-verification"
        className="rounded-[4px] border border-border bg-surface p-6 space-y-4"
      >
        <div className="border-b border-border pb-3">
          <span className="font-mono text-[11px] font-semibold text-accent uppercase">
            ADMIN VERIFICATION REQUIRED
          </span>
          <h2 className="mt-1 font-serif text-2xl font-normal">
            Request Faculty Verification
          </h2>
          <p className="mt-1 text-sm text-muted">
            {verificationStatus === "pending"
              ? "Your faculty verification request is pending administrator approval. Once verified, you can publish campus events, seminars, and talks from this dashboard."
              : verificationStatus === "rejected"
                ? "Your previous verification request was rejected. Update your department, designation, or supporting note and resubmit to an administrator."
                : "Email confirmation gives you basic access. Confirm your faculty details below to request administrator verification."}
          </p>
        </div>

        {status && (
          <div
            role={status.ok ? "status" : "alert"}
            className={`rounded-[4px] border p-3 text-sm ${
              status.ok
                ? "border-status-active/30 bg-status-active/10 text-status-active"
                : "border-accent/30 bg-accent/10 text-accent"
            }`}
          >
            {status.text}
          </div>
        )}

        <form onSubmit={handleRequestVerification} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="faculty-dept"
              className="block font-mono text-[11px] font-semibold text-foreground uppercase"
            >
              DEPARTMENT
            </label>
            <input
              id="faculty-dept"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="faculty-desig"
              className="block font-mono text-[11px] font-semibold text-foreground uppercase"
            >
              DESIGNATION
            </label>
            <input
              id="faculty-desig"
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Assistant Professor"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="faculty-note"
              className="block font-mono text-[11px] font-semibold text-foreground uppercase"
            >
              VERIFICATION NOTE (OPTIONAL)
            </label>
            <textarea
              id="faculty-note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional faculty profile link, office room, or note for the admin..."
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[4px] bg-accent px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy
                ? "Submitting..."
                : verificationStatus === "pending"
                  ? "Update Verification Request"
                  : "Request Verification from Admin →"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="rounded-[4px] border border-border bg-surface p-6">
      <div className="border-b border-border pb-3">
        <span className="font-mono text-[11px] font-semibold text-brand uppercase">
          FACULTY PUBLISHER
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal">
          Announce a Campus Talk, Seminar, or Reunion
        </h2>
      </div>

      {status && (
        <div
          role={status.ok ? "status" : "alert"}
          className={`mt-4 rounded-[4px] border p-3 text-sm ${
            status.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {status.text}
        </div>
      )}

      <form onSubmit={handlePublishEvent} className="mt-4 grid gap-4 sm:grid-cols-2">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event Title (e.g. Systems Research Colloquium)"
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
          onChange={(e) => setType(e.target.value as "Talk" | "Webinar" | "Reunion" | "Meetup")}
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="Talk">Talk</option>
          <option value="Webinar">Webinar</option>
          <option value="Meetup">Meetup</option>
          <option value="Reunion">Reunion</option>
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
          placeholder="Time (e.g. 17:00 IST)"
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
        />
        <textarea
          rows={3}
          required
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Summary & agenda for alumni and students..."
          className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? "Publishing..." : "Publish Event →"}
          </button>
        </div>
      </form>
    </section>
  );
}
