"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { MemberRole } from "@/lib/iiitl-identity";
import type { UserVerificationStatus } from "@/models/User";

export type ClaimCandidate = {
  id: string;
  name: string;
  batch: number | null;
  branch: string | null;
  degree: string | null;
  company: string | null;
  role: string | null;
  city: string | null;
  linkedinUrl: string | null;
};

export default function ClaimClient({
  initialRecords,
  memberRole,
  initialVerificationStatus,
  initialRollNumber,
  initialNote,
  initialPendingClaim,
}: {
  initialRecords: ClaimCandidate[];
  memberRole: MemberRole | null;
  initialVerificationStatus: UserVerificationStatus;
  initialRollNumber: string;
  initialNote: string;
  initialPendingClaim: ClaimCandidate | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<ClaimCandidate[]>(initialRecords);
  const [rollNumber, setRollNumber] = useState(initialRollNumber);
  const [note, setNote] = useState(initialNote);
  const [verificationStatus, setVerificationStatus] = useState<UserVerificationStatus>(
    initialVerificationStatus
  );
  const [pendingClaim, setPendingClaim] = useState<ClaimCandidate | null>(initialPendingClaim);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (memberRole === "faculty") {
    return (
      <div className="rounded-[4px] border border-border bg-surface p-6 text-sm">
        <p className="font-medium text-foreground">
          Faculty accounts do not claim student/alumni directory listings.
        </p>
        <p className="mt-1 text-muted">
          You can request faculty verification directly from an administrator on your dashboard.
        </p>
        <Link
          href="/dashboard/faculty#faculty-verification"
          className="mt-4 inline-block rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-white uppercase hover:opacity-90"
        >
          Go to Faculty Verification →
        </Link>
      </div>
    );
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/alumni/claim?q=${encodeURIComponent(query)}`);
      const data = (await res.json()) as { records?: ClaimCandidate[] };
      if (data.records) setRecords(data.records);
    } finally {
      setBusy(false);
    }
  }

  async function handleClaim(candidate: ClaimCandidate) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/alumni/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alumnusId: candidate.id,
          rollNumber: rollNumber.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        verificationStatus?: UserVerificationStatus;
      };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Failed to submit claim request." });
        return;
      }
      setPendingClaim(candidate);
      if (data.verificationStatus) {
        setVerificationStatus(data.verificationStatus);
      }
      setMessage({
        ok: true,
        text: `Claim & verification request sent to administrators for "${candidate.name}".`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelPending() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/alumni/claim", { method: "DELETE" });
      const data = (await res.json()) as {
        error?: string;
        verificationStatus?: UserVerificationStatus;
      };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Could not cancel request." });
        return;
      }
      setPendingClaim(null);
      if (data.verificationStatus) {
        setVerificationStatus(data.verificationStatus);
      }
      setMessage({ ok: true, text: "Pending claim request withdrawn." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleStandaloneRequest() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/verification/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber: rollNumber.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Could not submit verification request." });
        return;
      }
      setVerificationStatus("pending");
      setMessage({
        ok: true,
        text: "Verification request submitted to administrators for review.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {pendingClaim ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-brand/30 bg-brand/10 p-4 text-sm">
          <div>
            <div className="font-mono text-[11px] font-semibold text-brand uppercase">
              PENDING ADMIN APPROVAL
            </div>
            <p className="mt-1 text-foreground">
              You requested to claim <strong>{pendingClaim.name}</strong>
              {pendingClaim.batch ? ` (Batch ${pendingClaim.batch})` : ""}. An administrator will
              review and verify your account shortly.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCancelPending}
            className="cursor-pointer rounded-[4px] border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground hover:border-foreground disabled:opacity-50"
          >
            Withdraw Request
          </button>
        </div>
      ) : verificationStatus === "pending" ? (
        <div className="rounded-[4px] border border-brand/30 bg-brand/10 p-4 text-sm text-foreground">
          Your verification request is currently <strong>pending administrator review</strong>. You
          can still attach a directory profile below if you find your listing.
        </div>
      ) : verificationStatus === "rejected" ? (
        <div className="rounded-[4px] border border-accent/30 bg-accent/10 p-4 text-sm text-accent">
          Your previous verification request was rejected. Confirm your roll number or pick the right
          directory profile below and resubmit for admin approval.
        </div>
      ) : verificationStatus === "unverified" ? (
        <div className="rounded-[4px] border border-border bg-surface p-4 text-sm text-muted">
          Your email is confirmed. Pick your directory profile below to submit a claim and request
          administrator verification.
        </div>
      ) : null}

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

      {/* Supporting proof inputs sent alongside the claim request */}
      <div className="grid gap-3 rounded-[4px] border border-border bg-surface p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="claim-roll"
            className="block font-mono text-[11px] font-semibold text-foreground uppercase"
          >
            ROLL NUMBER (OPTIONAL)
          </label>
          <input
            id="claim-roll"
            type="text"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. LCI2023012"
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 font-mono text-sm uppercase"
          />
        </div>
        <div>
          <label
            htmlFor="claim-note"
            className="block font-mono text-[11px] font-semibold text-foreground uppercase"
          >
            NOTE FOR ADMIN (OPTIONAL)
          </label>
          <input
            id="claim-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Link or brief confirmation note"
            maxLength={500}
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, company, or branch in the directory..."
          className="flex-1 rounded-[4px] border border-border bg-background px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-[4px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          Search
        </button>
      </form>

      <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
        {records.map((r) => {
          const isCurrentPending = pendingClaim?.id === r.id;
          return (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-serif text-xl font-medium">{r.name}</span>
                  {r.linkedinUrl && (
                    <a
                      href={r.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] font-semibold text-brand hover:underline"
                    >
                      LINKEDIN ↗
                    </a>
                  )}
                </div>
                <div className="text-xs text-muted">
                  {[r.degree, r.branch, r.batch].filter(Boolean).join(" · ") || "Cohort unknown"}
                  {r.role || r.company
                    ? ` · ${[r.role, r.company].filter(Boolean).join(" @ ")}`
                    : ""}
                  {r.city ? ` · ${r.city}` : ""}
                </div>
              </div>
              <button
                type="button"
                disabled={busy || isCurrentPending}
                onClick={() => handleClaim(r)}
                className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-xs font-semibold text-white uppercase hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCurrentPending ? "Requested ✓" : "Claim & Request Verification"}
              </button>
            </div>
          );
        })}
        {records.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">
            No matching unclaimed directory records found.
          </p>
        )}
      </div>

      {verificationStatus !== "verified" && !pendingClaim && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-border bg-surface p-4 text-sm">
          <div>
            <div className="font-medium text-foreground">Not listed in the directory yet?</div>
            <p className="text-xs text-muted">
              Send a verification request directly to an administrator with your email and roll
              number above.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleStandaloneRequest}
            className="cursor-pointer rounded-[4px] border border-border bg-background px-4 py-2 font-mono text-xs font-semibold text-foreground uppercase hover:border-foreground disabled:opacity-50"
          >
            Request Verification Without Listing
          </button>
        </div>
      )}
    </div>
  );
}
