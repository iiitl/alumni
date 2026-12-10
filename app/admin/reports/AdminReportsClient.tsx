"use client";

import { useState } from "react";

type ReportRow = {
  id: string;
  reporterEmail: string;
  reportedEmail: string;
  reason: string;
  details: string | null;
  status: string;
};

export default function AdminReportsClient({
  initialReports,
}: {
  initialReports: ReportRow[];
}) {
  const [reports, setReports] = useState(initialReports);

  async function updateStatus(id: string, status: "reviewed" | "dismissed" | "action_taken") {
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }

  return (
    <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
      {reports.map((r) => (
        <div key={r.id} className="space-y-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <strong>{r.reason}</strong> · Reporter:{" "}
              <span className="font-mono text-xs">{r.reporterEmail}</span> → Reported:{" "}
              <span className="font-mono text-xs text-accent">{r.reportedEmail}</span>
            </div>
            <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
              {r.status}
            </span>
          </div>
          {r.details && <p className="text-sm text-muted">{r.details}</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            {(["reviewed", "action_taken", "dismissed"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateStatus(r.id, s)}
                className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-xs uppercase hover:bg-surface"
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      ))}
      {reports.length === 0 && (
        <p className="p-8 text-center text-sm text-muted">No safety reports filed.</p>
      )}
    </div>
  );
}
