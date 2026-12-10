"use client";

import { useState } from "react";
import {
  DONATION_STATUS_LABELS,
  DONATION_STATUSES,
  formatAmount,
  formatTransferDate,
  type DonationStatus,
} from "@/lib/donation-report";

export type DonationRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  amount: number;
  currency: string;
  transferDate: string;
  reference: string;
  batch: string | null;
  note: string | null;
  status: DonationStatus;
  reviewedByEmail: string | null;
  reviewedAt: string | null;
  confirmationSentAt: string | null;
  createdAt: string;
};

type Filter = "all" | DonationStatus;

const STATUS_CLASS: Record<DonationStatus, string> = {
  pending: "border-border bg-surface text-foreground",
  confirmed: "border-status-active/30 bg-status-active/10 text-status-active",
  not_found: "border-accent/30 bg-accent/10 text-accent",
};

function formatDateTime(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

/** Confirmed totals, one per currency. */
function confirmedTotals(rows: DonationRow[]): string {
  const totals = new Map<string, number>();
  for (const r of rows) {
    if (r.status === "confirmed") totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.amount);
  }
  if (totals.size === 0) return "nothing yet";
  return [...totals].map(([currency, amount]) => formatAmount(amount, currency)).join(" + ");
}

export default function AdminDonationsClient({
  initialRows,
  truncated,
}: {
  initialRows: DonationRow[];
  truncated: boolean;
}) {
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState<Filter>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const counts = Object.fromEntries(
    DONATION_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length])
  ) as Record<DonationStatus, number>;
  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  async function setStatus(row: DonationRow, status: DonationStatus) {
    if (
      status === "confirmed" &&
      !row.confirmationSentAt &&
      !window.confirm(
        `Mark ${formatAmount(row.amount, row.currency)} from ${row.name} as received? ` +
          `${row.email} will be emailed that their donation arrived.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/donations/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        donorEmailed?: boolean;
        confirmationSentAt?: string | null;
        reviewedByEmail?: string;
      };
      if (!res.ok) {
        setMsg({ ok: false, text: data.error ?? "Could not update the report." });
        return;
      }
      setRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                status,
                confirmationSentAt: data.confirmationSentAt ?? null,
                reviewedByEmail: data.reviewedByEmail ?? r.reviewedByEmail,
                reviewedAt: new Date().toISOString(),
              }
            : r
        )
      );
      if (status === "confirmed" && !row.confirmationSentAt) {
        setMsg(
          data.donorEmailed
            ? { ok: true, text: `Confirmed. ${row.email} has been emailed.` }
            : {
                ok: false,
                text: `Confirmed, but the email to ${row.email} could not be sent. Mark it confirmed again to retry.`,
              }
        );
      } else {
        setMsg({ ok: true, text: `Marked ${DONATION_STATUS_LABELS[status].toLowerCase()}.` });
      }
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Nothing was changed." });
    } finally {
      setBusyId(null);
    }
  }

  const filters: { key: Filter; label: string }[] = [
    { key: "pending", label: `Pending (${counts.pending})` },
    { key: "confirmed", label: `Confirmed (${counts.confirmed})` },
    { key: "not_found", label: `Not found (${counts.not_found})` },
    { key: "all", label: `All (${rows.length})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
                filter === f.key
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-foreground hover:border-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <a
          href="/api/admin/donations/export"
          download
          className="rounded-[4px] border border-border bg-background px-4 py-2 text-sm font-medium hover:border-foreground"
        >
          Download CSV
        </a>
      </div>

      <p className="text-sm text-muted">
        Confirmed so far: <span className="font-medium text-foreground">{confirmedTotals(rows)}</span>
        {truncated && " (from the newest reports shown here; the CSV has all of them)"}
      </p>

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

      <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
        {shown.map((r) => (
          <div key={r.id} className="space-y-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-lg font-medium text-foreground">
                  {formatAmount(r.amount, r.currency)}{" "}
                  <span className="text-base font-normal text-muted">from {r.name}</span>
                </div>
                <div className="font-mono text-xs text-muted">
                  {r.email}
                  {r.phone && ` · ${r.phone}`}
                  {r.batch && ` · ${r.batch}`}
                </div>
              </div>
              <span
                className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${STATUS_CLASS[r.status]}`}
              >
                {DONATION_STATUS_LABELS[r.status]}
              </span>
            </div>

            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-muted">Date sent</dt>
                <dd className="text-foreground">{formatTransferDate(r.transferDate)}</dd>
              </div>
              <div>
                <dt className="text-muted">Reference</dt>
                <dd className="font-mono break-all text-foreground select-all">{r.reference}</dd>
              </div>
              <div>
                <dt className="text-muted">Reported</dt>
                <dd className="text-foreground">{formatDateTime(r.createdAt)}</dd>
              </div>
            </dl>

            {r.note && <p className="whitespace-pre-line text-sm text-muted">{r.note}</p>}

            {r.reviewedByEmail && (
              <p className="font-mono text-xs text-muted">
                {DONATION_STATUS_LABELS[r.status]} by {r.reviewedByEmail}
                {r.reviewedAt && `, ${formatDateTime(r.reviewedAt)}`}
                {r.confirmationSentAt && " · donor emailed"}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {r.status !== "confirmed" && (
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => setStatus(r, "confirmed")}
                  className="cursor-pointer rounded-[2px] bg-brand px-2.5 py-1 font-mono text-xs text-white disabled:opacity-50"
                >
                  {r.confirmationSentAt ? "Mark confirmed" : "Confirm & email donor"}
                </button>
              )}
              {r.status !== "not_found" && (
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => setStatus(r, "not_found")}
                  className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-xs hover:bg-surface disabled:opacity-50"
                >
                  Not found
                </button>
              )}
              {r.status !== "pending" && (
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => setStatus(r, "pending")}
                  className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-xs hover:bg-surface disabled:opacity-50"
                >
                  Back to pending
                </button>
              )}
            </div>
          </div>
        ))}
        {shown.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">
            {rows.length === 0 ? "No donations reported yet." : "Nothing here."}
          </p>
        )}
      </div>
    </div>
  );
}
