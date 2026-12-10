"use client";

import { useState } from "react";
import Link from "next/link";

export type IncomingMentorshipRow = {
  id: string;
  studentName: string;
  studentCohort: string;
  topic: string;
  message: string;
  status: "pending" | "accepted" | "declined" | "completed";
  threadId: string | null;
};

export type IncomingReferralRow = {
  id: string;
  jobTitle: string;
  applicantName: string;
  applicantCohort: string;
  resumeUrl: string | null;
  coverNote: string;
  status: "pending" | "referred" | "declined";
};

export default function AlumniDashboardClient({
  initialOpenToMentorship,
  initialMentorships,
  initialReferrals,
}: {
  initialOpenToMentorship: boolean;
  initialMentorships: IncomingMentorshipRow[];
  initialReferrals: IncomingReferralRow[];
}) {
  const [openToMentorship, setOpenToMentorship] = useState(initialOpenToMentorship);
  const [mentorships, setMentorships] = useState(initialMentorships);
  const [referrals, setReferrals] = useState(initialReferrals);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function toggleMentorship() {
    setBusy("mentor-toggle");
    setFeedback(null);
    try {
      const next = !openToMentorship;
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ privacy: { openToMentorship: next } }),
      });
      if (res.ok) {
        setOpenToMentorship(next);
        setFeedback(
          next
            ? "You are now listed as available for student mentorship."
            : "Mentorship availability paused."
        );
      }
    } finally {
      setBusy(null);
    }
  }

  async function updateMentorship(id: string, status: "accepted" | "declined") {
    setBusy(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/mentorship/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { threadId?: string; error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? "Could not update mentorship request.");
        return;
      }
      setMentorships((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, status, threadId: data.threadId ?? m.threadId } : m
        )
      );
      setFeedback(`Mentorship request ${status}.`);
    } finally {
      setBusy(null);
    }
  }

  async function updateReferral(id: string, status: "referred" | "declined") {
    setBusy(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/jobs/referrals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setReferrals((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        setFeedback(`Referral marked as ${status}.`);
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          role="status"
          className="rounded-[4px] border border-status-active/30 bg-status-active/10 p-3 text-sm text-status-active"
        >
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-border bg-surface p-5">
        <div>
          <div className="font-mono text-[11px] font-semibold text-brand uppercase">
            MENTORSHIP OPT-IN
          </div>
          <p className="mt-1 text-sm text-muted">
            Students can reach you via relayed threads without seeing your email address.
          </p>
        </div>
        <button
          type="button"
          disabled={busy === "mentor-toggle"}
          onClick={toggleMentorship}
          className={`cursor-pointer rounded-[4px] px-4 py-2 font-mono text-xs font-semibold uppercase transition-colors ${
            openToMentorship
              ? "bg-status-active text-white"
              : "border border-border bg-background text-foreground hover:border-foreground"
          }`}
        >
          {openToMentorship ? "Available to Mentor ✓" : "Opt In to Mentor"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Incoming Mentorship Requests */}
        <section className="rounded-[4px] border border-border bg-background p-6">
          <h2 className="border-b border-border pb-3 font-serif text-2xl font-normal">
            Incoming Mentorship Requests ({mentorships.length})
          </h2>
          <div className="mt-4 divide-y divide-border">
            {mentorships.map((m) => (
              <div key={m.id} className="space-y-2 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">{m.topic}</div>
                    <div className="font-mono text-xs text-muted">
                      From {m.studentName} ({m.studentCohort})
                    </div>
                  </div>
                  <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                    {m.status}
                  </span>
                </div>
                <p className="text-sm text-muted">{m.message}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {m.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busy === m.id}
                        onClick={() => updateMentorship(m.id, "accepted")}
                        className="cursor-pointer rounded-[2px] bg-brand px-3 py-1 font-mono text-xs text-white"
                      >
                        Accept &amp; Open Thread
                      </button>
                      <button
                        type="button"
                        disabled={busy === m.id}
                        onClick={() => updateMentorship(m.id, "declined")}
                        className="cursor-pointer rounded-[2px] border border-border px-3 py-1 font-mono text-xs text-muted"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {m.threadId && (
                    <Link
                      href={`/messages/${m.threadId}`}
                      className="font-mono text-xs text-accent underline"
                    >
                      Open Message Thread →
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {mentorships.length === 0 && (
              <p className="py-6 text-sm text-muted">No mentorship requests yet.</p>
            )}
          </div>
        </section>

        {/* Incoming Job Referral Requests */}
        <section className="rounded-[4px] border border-border bg-background p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-serif text-2xl font-normal">
              Incoming Referral Requests ({referrals.length})
            </h2>
            <Link href="/jobs" className="font-mono text-xs text-accent hover:underline">
              Post Role →
            </Link>
          </div>
          <div className="mt-4 divide-y divide-border">
            {referrals.map((r) => (
              <div key={r.id} className="space-y-2 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">{r.jobTitle}</div>
                    <div className="font-mono text-xs text-muted">
                      {r.applicantName} ({r.applicantCohort})
                    </div>
                  </div>
                  <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                    {r.status}
                  </span>
                </div>
                <p className="text-sm text-muted">{r.coverNote}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {r.resumeUrl && (
                    <a
                      href={r.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-brand underline"
                    >
                      View CV ↗
                    </a>
                  )}
                  {r.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => updateReferral(r.id, "referred")}
                        className="cursor-pointer rounded-[2px] bg-brand px-3 py-1 font-mono text-xs text-white"
                      >
                        Mark Referred
                      </button>
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => updateReferral(r.id, "declined")}
                        className="cursor-pointer rounded-[2px] border border-border px-3 py-1 font-mono text-xs text-muted"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {referrals.length === 0 && (
              <p className="py-6 text-sm text-muted">
                Referral requests for jobs you post will appear here.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
