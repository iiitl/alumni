"use client";

import { useMemo, useState } from "react";

export type ReviewAlumnusRow = {
  id: string;
  name: string;
  linkedinUrl: string | null;
  batch: number | null;
  branch: string | null;
  degree: string | null;
  role: string | null;
  company: string | null;
  city: string | null;
  iiitlEducationFound: boolean | null;
  verificationStatus: "pending" | "approved" | "claimed" | "rejected";
  source: string | null;
};

export default function AdminAlumniClient({
  initialRecords,
}: {
  initialRecords: ReviewAlumnusRow[];
}) {
  const [records, setRecords] = useState(initialRecords);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [inviteId, setInviteId] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const visible = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter !== "all" && r.verificationStatus !== statusFilter) return false;
      if (flaggedOnly && r.iiitlEducationFound !== false) return false;
      return true;
    });
  }, [records, statusFilter, flaggedOnly]);

  async function setStatus(
    id: string,
    verificationStatus: "approved" | "rejected" | "pending"
  ) {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/alumni/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Failed to update record." });
        return;
      }
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, verificationStatus } : r))
      );
      setMessage({ ok: true, text: `Record marked as ${verificationStatus}.` });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendInvite(id: string) {
    if (!inviteEmail.trim()) return;
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/alumni/${id}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        emailSent?: boolean;
        inviteUrl?: string;
      };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Failed to send invite." });
        return;
      }
      setInviteId(null);
      setInviteEmail("");
      setMessage({
        ok: true,
        text: data.emailSent
          ? "Invitation email dispatched."
          : `Invitation token created (Mailgun not configured${data.inviteUrl ? `: ${data.inviteUrl}` : ""}).`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRequeueStale() {
    setBusyId("requeue");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/alumni/requeue-stale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ olderThanDays: 90 }),
      });
      const data = (await res.json()) as { error?: string; requeued?: number };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Requeue failed." });
        return;
      }
      setMessage({
        ok: true,
        text: `Requeued ${data.requeued ?? 0} profile(s) older than 90 days for scraper refresh.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          role={message.ok ? "status" : "alert"}
          className={`rounded-[4px] border p-3 text-sm ${
            message.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["pending", "approved", "claimed", "rejected", "all"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
                statusFilter === tab
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-foreground hover:border-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
          <label className="ml-2 flex cursor-pointer items-center gap-2 font-mono text-xs text-foreground">
            <input
              type="checkbox"
              checked={flaggedOnly}
              onChange={(e) => setFlaggedOnly(e.target.checked)}
              className="size-4 accent-accent"
            />
            Flagged (iiitlEducationFound = false)
          </label>
        </div>

        <button
          type="button"
          disabled={busyId === "requeue"}
          onClick={handleRequeueStale}
          className="cursor-pointer rounded-[2px] border border-border bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-brand uppercase hover:border-foreground disabled:opacity-50"
        >
          Requeue Stale (&gt;90d)
        </button>
      </div>

      <div className="space-y-3">
        {visible.map((r) => (
          <article
            key={r.id}
            className="flex flex-col justify-between gap-4 rounded-[4px] border border-border bg-background p-5 lg:flex-row lg:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-xl font-medium text-foreground">{r.name}</h2>
                <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                  {r.verificationStatus}
                </span>
                {r.iiitlEducationFound === false && (
                  <span className="rounded-[2px] border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent uppercase">
                    ⚠ IIITL EDUCATION NOT FOUND
                  </span>
                )}
              </div>
              <p className="text-sm text-muted">
                {[r.role && r.company ? `${r.role} @ ${r.company}` : r.role || r.company, r.city]
                  .filter(Boolean)
                  .join(" · ") || "No role/company details"}
              </p>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
                <span>
                  {[r.degree, r.branch, r.batch].filter(Boolean).join(" · ") || "Cohort unknown"}
                </span>
                {r.linkedinUrl && (
                  <a
                    href={r.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand underline"
                  >
                    LinkedIn ↗
                  </a>
                )}
              </div>

              {inviteId === r.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Personal or institute email for invite"
                    className="rounded-[4px] border border-border bg-surface px-3 py-1.5 text-sm sm:w-72"
                  />
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleSendInvite(r.id)}
                    className="cursor-pointer rounded-[2px] bg-brand px-3 py-1.5 font-mono text-xs text-white"
                  >
                    Send Invite Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteId(null)}
                    className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1.5 font-mono text-xs text-muted"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {r.verificationStatus !== "claimed" && (
                <>
                  {r.verificationStatus !== "approved" && (
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => setStatus(r.id, "approved")}
                      className="cursor-pointer rounded-[2px] bg-brand px-3 py-1.5 font-mono text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                  )}
                  {r.verificationStatus !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => setStatus(r.id, "rejected")}
                      className="cursor-pointer rounded-[2px] border border-accent/40 bg-accent/10 px-3 py-1.5 font-mono text-xs font-medium text-accent hover:bg-accent/20 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                  {(r.verificationStatus === "pending" || r.verificationStatus === "approved") && (
                    <button
                      type="button"
                      onClick={() => {
                        setInviteId(r.id);
                        setInviteEmail("");
                      }}
                      className="cursor-pointer rounded-[2px] border border-border px-3 py-1.5 font-mono text-xs text-foreground hover:bg-surface"
                    >
                      Invite to Claim
                    </button>
                  )}
                </>
              )}
            </div>
          </article>
        ))}

        {visible.length === 0 && (
          <div className="rounded-[4px] border border-border bg-surface p-10 text-center text-sm text-muted">
            No alumni records match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
