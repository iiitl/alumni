"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionUserRecord } from "@/lib/rbac";

type AdditionalEmailItem = {
  email: string;
  verified: boolean;
};

export default function ProfileEditClient({
  user,
  initialEmails,
}: {
  user: SessionUserRecord;
  initialEmails: AdditionalEmailItem[];
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [headline, setHeadline] = useState(user.headline ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [company, setCompany] = useState(user.company ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const [department, setDepartment] = useState(user.department ?? "");
  const [designation, setDesignation] = useState(user.designation ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl ?? "");
  const [skillsText, setSkillsText] = useState(user.skills.join(", "));
  const [privacy, setPrivacy] = useState(user.privacy);

  const [emails, setEmails] = useState<AdditionalEmailItem[]>(initialEmails);
  const [newEmail, setNewEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(user.image ?? "");
  const [deletePassword, setDeletePassword] = useState("");

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          headline,
          bio,
          company,
          city,
          department,
          designation,
          linkedinUrl,
          skills,
          privacy,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Failed to update profile." });
        return;
      }
      setStatus({ ok: true, text: "Profile and privacy settings saved." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAvatarUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("avatar") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;

    setBusy(true);
    setStatus(null);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body: fd });
      const data = (await res.json()) as { error?: string; photoUrl?: string };
      if (!res.ok || !data.photoUrl) {
        setStatus({ ok: false, text: data.error ?? "Avatar upload failed." });
        return;
      }
      setAvatarUrl(data.photoUrl);
      setStatus({ ok: true, text: "Profile photo updated in R2." });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddEmail(e: FormEvent) {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/profile/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        emailSent?: boolean;
      };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Could not add email." });
        return;
      }
      const cleaned = newEmail.trim().toLowerCase();
      setEmails((prev) => [
        ...prev.filter((item) => item.email !== cleaned),
        { email: cleaned, verified: false },
      ]);
      setNewEmail("");
      setStatus({
        ok: true,
        text: data.emailSent
          ? "Verification link sent to your personal email."
          : "Personal email added (check Mailgun configuration to deliver link).",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveEmail(email: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/profile/emails?email=${encodeURIComponent(email)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEmails((prev) => prev.filter((item) => item.email !== email));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: data.error ?? "Could not delete account." });
        return;
      }
      window.location.href = "/";
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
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

      {/* Profile + Privacy Form */}
      <form onSubmit={handleSave} className="space-y-6 rounded-[4px] border border-border bg-background p-6">
        <h2 className="border-b border-border pb-3 font-serif text-2xl font-normal">
          Profile Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Staff Engineer · Distributed Systems"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">Company / Organization</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          {user.memberRole === "faculty" && (
            <>
              <div>
                <label className="block font-mono text-xs uppercase text-foreground">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase text-foreground">Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">LinkedIn URL</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/username"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase text-foreground">Skills (comma-separated)</label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Go, TypeScript, Distributed Systems"
              className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-xs uppercase text-foreground">Bio</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-3 border-t border-border pt-5">
          <h3 className="font-mono text-xs font-semibold tracking-[0.6px] text-foreground uppercase">
            PER-FIELD PRIVACY CONTROLS
          </h3>
          {(
            [
              { key: "showCompany", label: "Show my company / organization to members" },
              { key: "showCity", label: "Show my current city on my profile" },
              { key: "showLinkedIn", label: "Show my LinkedIn URL to signed-in members" },
              { key: "showRollNumber", label: "Show my roll number to signed-in members" },
              { key: "showEmailToMembers", label: "Show my email address to signed-in members" },
              { key: "openToMentorship", label: "List me as available for student mentorship" },
            ] as const
          ).map((item) => (
            <label key={item.key} className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={privacy[item.key]}
                onChange={(e) =>
                  setPrivacy((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="size-4 accent-accent"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-[4px] bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save Profile & Privacy"}
        </button>
      </form>

      {/* Avatar Upload */}
      <form onSubmit={handleAvatarUpload} className="space-y-4 rounded-[4px] border border-border bg-surface p-6">
        <h2 className="font-serif text-2xl font-normal">Profile Photo (Cloudflare R2)</h2>
        {avatarUrl && (
          <p className="font-mono text-xs break-all text-muted">Current URL: {avatarUrl}</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required className="text-sm" />
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] border border-border bg-background px-4 py-2 text-sm font-medium hover:border-foreground"
          >
            Upload Avatar
          </button>
        </div>
      </form>

      {/* Additional Personal Emails */}
      <div className="space-y-4 rounded-[4px] border border-border bg-background p-6">
        <h2 className="font-serif text-2xl font-normal">Additional Personal / Recovery Emails</h2>
        <p className="text-sm text-muted">
          Add a personal email so you can recover your account even if you lose access to your{" "}
          <code>@iiitl.ac.in</code> mailbox.
        </p>
        <form onSubmit={handleAddEmail} className="flex flex-wrap gap-2">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="personal@example.com"
            className="flex-1 rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-[4px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Add &amp; Verify
          </button>
        </form>
        <div className="divide-y divide-border">
          {emails.map((item) => (
            <div key={item.email} className="flex items-center justify-between py-2 text-sm">
              <div>
                <span className="font-mono">{item.email}</span>
                <span className="ml-2 rounded-[2px] border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                  {item.verified ? "verified" : "pending"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveEmail(item.email)}
                className="cursor-pointer font-mono text-xs text-accent hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Data Export & Account Deletion */}
      <div id="danger" className="space-y-4 rounded-[4px] border border-accent/40 bg-accent/5 p-6">
        <h2 className="font-serif text-2xl font-normal text-accent">
          Data Export &amp; Account Deletion
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/profile/export"
            download="iiitl-alumni-data-export.json"
            className="rounded-[4px] border border-border bg-background px-4 py-2 font-mono text-xs font-semibold uppercase hover:border-foreground"
          >
            Download Full JSON Export
          </a>
        </div>
        {user.role !== "owner" && (
          <form onSubmit={handleDeleteAccount} className="flex flex-wrap items-center gap-3 border-t border-accent/20 pt-4">
            <input
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Confirm password to delete account"
              className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm sm:w-72"
            />
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Delete My Account
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
