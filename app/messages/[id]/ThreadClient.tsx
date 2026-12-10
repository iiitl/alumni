"use client";

import { FormEvent, useState } from "react";

export type ThreadMessageRow = {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
};

export default function ThreadClient({
  threadId,
  currentUserId,
  otherUserId,
  otherUserName,
  initialMessages,
  initialBlocked,
}: {
  threadId: string;
  currentUserId: string;
  otherUserId: string | null;
  otherUserName: string;
  initialMessages: ThreadMessageRow[];
  initialBlocked: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [blocked, setBlocked] = useState(initialBlocked);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("Spam or unsolicited pitch");
  const [reportDetails, setReportDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/messages/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: { id: string; senderId: string; body: string; createdAt: string };
      };
      if (!res.ok || !data.message) {
        setStatus({ ok: false, text: data.error ?? "Failed to send message." });
        return;
      }
      setMessages((prev) => [
        ...prev,
        { ...data.message!, senderName: "You" },
      ]);
      setBody("");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleBlock() {
    if (!otherUserId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${otherUserId}/block`, { method: "POST" });
      const data = (await res.json()) as { blocked?: boolean };
      if (res.ok) {
        setBlocked(Boolean(data.blocked));
        setStatus({
          ok: true,
          text: data.blocked
            ? `Blocked ${otherUserName}. They can no longer message you.`
            : `Unblocked ${otherUserName}.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleReport(e: FormEvent) {
    e.preventDefault();
    if (!otherUserId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedUserId: otherUserId,
          threadId,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      if (res.ok) {
        setShowReport(false);
        setReportDetails("");
        setStatus({ ok: true, text: "Safety report submitted to administrators." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {otherUserId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-border bg-surface px-4 py-3 text-xs">
          <span className="font-mono text-muted">
            Conversation with <strong className="text-foreground">{otherUserName}</strong> (emails stay hidden)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleToggleBlock}
              className="cursor-pointer rounded-[2px] border border-border bg-background px-2.5 py-1 font-mono uppercase hover:border-foreground"
            >
              {blocked ? "Unblock User" : "Block User"}
            </button>
            <button
              type="button"
              onClick={() => setShowReport((p) => !p)}
              className="cursor-pointer rounded-[2px] border border-accent/40 bg-accent/10 px-2.5 py-1 font-mono text-accent uppercase"
            >
              Report
            </button>
          </div>
        </div>
      )}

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

      {showReport && otherUserId && (
        <form onSubmit={handleReport} className="space-y-3 rounded-[4px] border border-accent/30 bg-accent/5 p-4">
          <div className="font-mono text-xs font-semibold text-accent uppercase">
            REPORT CONVERSATION
          </div>
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="Spam or unsolicited pitch">Spam or unsolicited pitch</option>
            <option value="Harassment or abuse">Harassment or abuse</option>
            <option value="Impersonation">Impersonation</option>
            <option value="Other policy violation">Other policy violation</option>
          </select>
          <textarea
            rows={2}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Additional details for moderators..."
            className="w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] bg-accent px-4 py-1.5 text-xs font-semibold text-white uppercase"
          >
            Submit Report
          </button>
        </form>
      )}

      <div className="space-y-3 rounded-[4px] border border-border bg-background p-5">
        {messages.map((m) => {
          const mine = m.senderId === currentUserId;
          return (
            <div
              key={m.id}
              className={`rounded-[4px] border p-3.5 text-sm ${
                mine ? "ml-6 border-brand/30 bg-surface" : "mr-6 border-border bg-background"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-muted">
                <span className="font-semibold text-foreground">{mine ? "You" : m.senderName}</span>
                <span>{m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}</span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-foreground">{m.body}</p>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSend} className="space-y-3">
        <textarea
          rows={3}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a reply (notification will be relayed by email without exposing email addresses)..."
          className="w-full rounded-[4px] border border-border bg-background px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={busy || blocked}
          className="cursor-pointer rounded-[4px] bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? "Sending..." : "Send Reply →"}
        </button>
      </form>
    </div>
  );
}
