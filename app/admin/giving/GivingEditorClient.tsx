"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import {
  ACCOUNT_FIELDS,
  ACCOUNT_LABELS,
  MAX_SECTION_BODY,
  MAX_SECTION_TITLE,
  MAX_SECTIONS,
  type AccountField,
  type GivingAccount,
  type GivingContent,
} from "@/lib/giving-input";

type EditableSection = { key: number; title: string; body: string };

const PLACEHOLDERS: Record<AccountField, string> = {
  holderName: "Name on the account",
  bankName: "e.g. State Bank of India",
  accountNumber: "e.g. 12345678901",
  ifsc: "e.g. SBIN0001234",
  branch: "e.g. Chak Ganjaria, Lucknow",
  upiId: "e.g. name@sbi",
};

const inputClass =
  "w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm";

export default function GivingEditorClient({ initialContent }: { initialContent: GivingContent }) {
  const nextKey = useRef(initialContent.sections.length);
  const [account, setAccount] = useState<GivingAccount>(initialContent.account);
  const [sections, setSections] = useState<EditableSection[]>(
    initialContent.sections.map((s, i) => ({ key: i, ...s }))
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function updateSection(key: number, change: Partial<EditableSection>) {
    setSections((prev) => prev.map((s) => (s.key === key ? { ...s, ...change } : s)));
  }

  function moveSection(index: number, by: -1 | 1) {
    setSections((prev) => {
      const next = [...prev];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  function addSection() {
    setSections((prev) => [...prev, { key: nextKey.current++, title: "", body: "" }]);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/giving", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account,
          sections: sections.map(({ title, body }) => ({ title, body })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        content?: GivingContent;
      };
      if (!res.ok || !data.content) {
        setMsg({ ok: false, text: data.error ?? "Could not save the page." });
        return;
      }
      // Show what was saved: trimmed values, blank sections dropped.
      setAccount(data.content.account);
      setSections(data.content.sections.map((s) => ({ key: nextKey.current++, ...s })));
      setMsg({ ok: true, text: "Saved. The Give Back page now shows these details." });
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Nothing was saved." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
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

      <fieldset className="grid gap-4 rounded-[4px] border border-border bg-surface p-6 sm:grid-cols-2">
        <legend className="px-1 font-serif text-2xl">Bank account</legend>
        {ACCOUNT_FIELDS.map((field) => (
          <label key={field} className="space-y-1 text-sm">
            <span className="font-medium text-foreground">{ACCOUNT_LABELS[field]}</span>
            <input
              type="text"
              value={account[field] ?? ""}
              onChange={(e) => setAccount((prev) => ({ ...prev, [field]: e.target.value }))}
              placeholder={PLACEHOLDERS[field]}
              autoComplete="off"
              spellCheck={false}
              className={`${inputClass} ${
                field === "accountNumber" || field === "ifsc" || field === "upiId" ? "font-mono" : ""
              }`}
            />
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-4 rounded-[4px] border border-border bg-surface p-6">
        <legend className="px-1 font-serif text-2xl">Sections</legend>
        <p className="text-sm text-muted">
          Optional text shown below the bank details, in this order. Plain text; blank lines
          start a new paragraph.
        </p>

        {sections.map((section, index) => (
          <div key={section.key} className="space-y-3 rounded-[4px] border border-border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-muted uppercase">
                Section {index + 1}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                  className="cursor-pointer rounded-[2px] border border-border px-2 py-1 font-mono text-xs disabled:cursor-default disabled:opacity-40"
                >
                  ↑ Up
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(index, 1)}
                  disabled={index === sections.length - 1}
                  className="cursor-pointer rounded-[2px] border border-border px-2 py-1 font-mono text-xs disabled:cursor-default disabled:opacity-40"
                >
                  ↓ Down
                </button>
                <button
                  type="button"
                  onClick={() => setSections((prev) => prev.filter((s) => s.key !== section.key))}
                  className="cursor-pointer rounded-[2px] border border-accent/40 px-2 py-1 font-mono text-xs text-accent"
                >
                  Remove
                </button>
              </div>
            </div>
            <input
              type="text"
              value={section.title}
              onChange={(e) => updateSection(section.key, { title: e.target.value })}
              placeholder="Heading"
              aria-label={`Section ${index + 1} heading`}
              maxLength={MAX_SECTION_TITLE}
              className={inputClass}
            />
            <textarea
              rows={5}
              value={section.body}
              onChange={(e) => updateSection(section.key, { body: e.target.value })}
              placeholder="Text"
              aria-label={`Section ${index + 1} text`}
              maxLength={MAX_SECTION_BODY}
              className={inputClass}
            />
          </div>
        ))}

        <button
          type="button"
          onClick={addSection}
          disabled={sections.length >= MAX_SECTIONS}
          className="cursor-pointer rounded-[4px] border border-border bg-background px-4 py-2 text-sm font-medium disabled:cursor-default disabled:opacity-40"
        >
          + Add section
        </button>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-[4px] bg-accent px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save page"}
        </button>
        <Link href="/giving" target="_blank" className="text-sm text-muted underline hover:text-accent">
          View the public page
        </Link>
      </div>
    </form>
  );
}
