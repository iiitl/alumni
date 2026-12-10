"use client";

import { useState } from "react";

type ContactRow = {
  id: string;
  name: string;
  email: string;
  category: string;
  message: string;
  status: "new" | "reviewed" | "resolved";
  createdAt: string;
};

export default function AdminContactsClient({
  initialMessages,
}: {
  initialMessages: ContactRow[];
}) {
  const [items, setItems] = useState(initialMessages);

  async function updateStatus(id: string, status: "reviewed" | "resolved") {
    const res = await fetch(`/api/admin/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    }
  }

  return (
    <div className="divide-y divide-border rounded-[4px] border border-border bg-background">
      {items.map((m) => (
        <div key={m.id} className="space-y-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-medium text-foreground">{m.name}</span>{" "}
              <span className="font-mono text-xs text-muted">&lt;{m.email}&gt;</span>
              <span className="ml-2 rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] uppercase">
                {m.category}
              </span>
            </div>
            <span className="font-mono text-xs uppercase text-brand">{m.status}</span>
          </div>
          <p className="whitespace-pre-line text-sm text-muted">{m.message}</p>
          <div className="flex items-center gap-2 pt-1">
            {m.status !== "reviewed" && (
              <button
                type="button"
                onClick={() => updateStatus(m.id, "reviewed")}
                className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-xs hover:bg-surface"
              >
                Mark Reviewed
              </button>
            )}
            {m.status !== "resolved" && (
              <button
                type="button"
                onClick={() => updateStatus(m.id, "resolved")}
                className="cursor-pointer rounded-[2px] bg-brand px-2.5 py-1 font-mono text-xs text-white"
              >
                Mark Resolved
              </button>
            )}
          </div>
        </div>
      ))}
      {items.length === 0 && (
        <p className="p-8 text-center text-sm text-muted">No contact messages yet.</p>
      )}
    </div>
  );
}
