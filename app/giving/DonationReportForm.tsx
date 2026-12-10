"use client";

import { FormEvent, useState } from "react";
import {
  CURRENCIES,
  EARLIEST_TRANSFER_DATE,
  MAX_BATCH,
  MAX_NAME,
  MAX_NOTE,
} from "@/lib/donation-report";

const inputClass =
  "mt-1 h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm";

/**
 * Lets a donor tell us about a transfer to the alumni fund's account, so an
 * admin can look for it in the statement and thank them.
 */
export default function DonationReportForm({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string>("INR");
  const [transferDate, setTransferDate] = useState("");
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [batch, setBatch] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/giving/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, amount, currency, transferDate, reference, phone, batch, note }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus({
          ok: false,
          text:
            data.error ??
            (res.status === 429
              ? "Too many tries. Please wait a few minutes and try again."
              : "Could not send the details. Please try again."),
        });
        return;
      }
      setStatus({
        ok: true,
        text: `Thank you! We've emailed a copy to ${email.trim()}, and we'll email again once the transfer shows in the account.`,
      });
      setAmount("");
      setTransferDate("");
      setReference("");
      setNote("");
    } catch {
      setStatus({ ok: false, text: "Could not reach the server. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="donation-name" className="text-sm font-medium">
            Your name
          </label>
          <input
            id="donation-name"
            type="text"
            required
            maxLength={MAX_NAME}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="donation-email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="donation-email"
            type="email"
            required
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="donation-amount" className="text-sm font-medium">
            Amount sent
          </label>
          <div className="flex gap-2">
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={`${inputClass} w-24 shrink-0`}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              id="donation-amount"
              type="number"
              required
              min="1"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label htmlFor="donation-date" className="text-sm font-medium">
            Date sent
          </label>
          <input
            id="donation-date"
            type="date"
            required
            min={EARLIEST_TRANSFER_DATE}
            value={transferDate}
            onChange={(e) => setTransferDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="donation-reference" className="text-sm font-medium">
            Transaction reference
          </label>
          <input
            id="donation-reference"
            type="text"
            required
            maxLength={60}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="donation-reference-help"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className={`${inputClass} font-mono`}
          />
          <p id="donation-reference-help" className="mt-1 text-xs text-muted">
            The UTR number for NEFT, RTGS or IMPS, or the UPI reference (UTR / RRN). Your bank
            app shows it in the transaction details.
          </p>
        </div>

        <div>
          <label htmlFor="donation-phone" className="text-sm font-medium">
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="donation-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="donation-batch" className="text-sm font-medium">
            Batch <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="donation-batch"
            type="text"
            maxLength={MAX_BATCH}
            placeholder="e.g. B.Tech IT 2023"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="donation-note" className="text-sm font-medium">
            Note <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="donation-note"
            rows={3}
            maxLength={MAX_NOTE}
            placeholder="Anything we should know, such as what you'd like the gift to support"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 cursor-pointer items-center rounded-[4px] bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {busy ? "Sending..." : "Send details"}
      </button>
    </form>
  );
}
