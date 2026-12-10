"use client";

import { FormEvent, useState } from "react";

export type MentorCard = {
  id: string;
  name: string;
  branch: string | null;
  graduationYear: number | null;
  company: string | null;
  city: string | null;
  headline: string | null;
  skills: string[];
};

export default function MentorshipClient({
  mentors,
  initialMentorId,
}: {
  mentors: MentorCard[];
  initialMentorId?: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialMentorId && mentors.some((m) => m.id === initialMentorId)
      ? initialMentorId
      : null
  );
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedMentor = mentors.find((m) => m.id === selectedId) ?? null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedMentor) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/mentorship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentorId: selectedMentor.id, topic, message }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error ?? "Failed to send request." });
        return;
      }
      setFeedback({
        ok: true,
        text: `Mentorship request relayed privately to ${selectedMentor.name}. Neither party's email address is shared.`,
      });
      setSelectedId(null);
      setTopic("");
      setMessage("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`rounded-[4px] border p-4 text-sm ${
            feedback.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {selectedMentor && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[4px] border border-border bg-surface p-6"
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold text-accent uppercase">
                RELAYED MENTORSHIP REQUEST
              </span>
              <h2 className="mt-1 font-serif text-2xl">Request mentorship from {selectedMentor.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-xs"
            >
              Cancel
            </button>
          </div>
          <div>
            <label className="block font-mono text-xs uppercase">Topic</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Distributed systems career advice / MS applications"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce your batch, goals, and specific questions..."
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] bg-accent px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Sending..." : "Send Private Mentorship Request →"}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {mentors.map((mentor) => (
          <article
            key={mentor.id}
            className="flex flex-col justify-between rounded-[4px] border border-border bg-background p-5"
          >
            <div>
              <div className="font-mono text-[11px] font-semibold text-brand uppercase">
                {[mentor.branch, mentor.graduationYear ? `'${String(mentor.graduationYear).slice(-2)}` : null]
                  .filter(Boolean)
                  .join(" · ") || "IIITL ALUMNI"}
              </div>
              <h3 className="mt-1 font-serif text-2xl font-medium">{mentor.name}</h3>
              <p className="mt-1 text-sm text-muted">
                {[mentor.company, mentor.city].filter(Boolean).join(" · ") || mentor.headline || "Available Mentor"}
              </p>
              {mentor.skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {mentor.skills.slice(0, 4).map((s) => (
                    <span
                      key={s}
                      className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedId(mentor.id)}
              className="mt-5 w-full cursor-pointer rounded-[4px] border border-border bg-surface px-4 py-2 text-xs font-semibold uppercase hover:border-foreground"
            >
              Request Mentorship →
            </button>
          </article>
        ))}

        {mentors.length === 0 && (
          <div className="col-span-full rounded-[4px] border border-border bg-surface p-10 text-center text-sm text-muted">
            No alumni mentors have opted in yet. Verified alumni can enable mentorship in their
            dashboard or profile settings.
          </div>
        )}
      </div>
    </div>
  );
}
