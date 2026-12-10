"use client";

import { FormEvent, useState } from "react";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<
    "general" | "meetup_proposal" | "story_submission" | "account_help"
  >("general");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Failed to send message." });
        return;
      }
      setStatus({
        ok: true,
        text: "Message saved and forwarded to the Axios & Alumni admin team.",
      });
      setName("");
      setEmail("");
      setMessage("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-background p-6"
    >
      {status && (
        <div
          role={status.ok ? "status" : "alert"}
          className={`rounded-md border p-3 text-sm ${
            status.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {status.text}
        </div>
      )}
      <div>
        <label htmlFor="contact-name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="contact-email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="contact-category" className="text-sm font-medium">
          Topic
        </label>
        <select
          id="contact-category"
          value={category}
          onChange={(e) =>
            setCategory(
              e.target.value as
                | "general"
                | "meetup_proposal"
                | "story_submission"
                | "account_help"
            )
          }
          className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="general">General Question / Contribution</option>
          <option value="meetup_proposal">City Meetup Proposal</option>
          <option value="story_submission">News / Dispatch Submission</option>
          <option value="account_help">Account / Verification Help</option>
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className="text-sm font-medium">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 cursor-pointer items-center rounded-md bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {busy ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
