"use client";

import { FormEvent, useMemo, useState } from "react";
import type { AdminUserRow } from "@/lib/admin-users";
import type { MemberRole, SystemRole } from "@/lib/rbac";

export type { AdminUserRow };

export default function AdminUsersClient({
  initialUsers,
  isOwner,
}: {
  initialUsers: AdminUserRow[];
  isOwner: boolean;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Owner create-admin state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminMemberRole, setAdminMemberRole] = useState<MemberRole>("faculty");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const admins = useMemo(
    () => users.filter((u) => u.role === "admin" || u.role === "owner"),
    [users]
  );

  const pendingCount = useMemo(
    () => users.filter((u) => u.verificationStatus === "pending" || Boolean(u.pendingClaim)).length,
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "pending" && u.verificationStatus !== "pending" && !u.pendingClaim) {
        return false;
      }
      if (filter === "student" && u.memberRole !== "student") return false;
      if (filter === "alumni" && u.memberRole !== "alumni") return false;
      if (filter === "faculty" && u.memberRole !== "faculty") return false;
      if (filter === "admins" && u.role !== "admin" && u.role !== "owner") return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.rollNumber ?? ""} ${u.branch ?? ""} ${u.pendingClaim?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, filter, search]);

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail,
          name: adminName,
          password: adminPassword || undefined,
          memberRole: adminMemberRole,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        setupEmailQueued?: boolean;
        user?: { id: string; email: string; name: string; role: SystemRole; memberRole: MemberRole | null };
      };
      if (!res.ok || !data.user) {
        setStatusMessage({ ok: false, text: data.error ?? "Could not create admin." });
        return;
      }

      setUsers((prev) => {
        const exists = prev.some((u) => u.id === data.user!.id);
        if (exists) {
          return prev.map((u) =>
            u.id === data.user!.id
              ? { ...u, role: "admin", verificationStatus: "verified" }
              : u
          );
        }
        return [
          {
            id: data.user!.id,
            name: data.user!.name,
            email: data.user!.email,
            role: "admin",
            memberRole: data.user!.memberRole,
            rollNumber: null,
            branch: null,
            graduationYear: null,
            department: null,
            designation: null,
            verificationStatus: "verified",
            verificationMethod: "admin_manual",
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
      setAdminEmail("");
      setAdminName("");
      setAdminPassword("");
      setStatusMessage({
        ok: true,
        text: data.setupEmailQueued
          ? `Admin created for ${data.user.email} and a 24h password-setup link has been emailed.`
          : `Admin privileges granted to ${data.user.email}.`,
      });
    } finally {
      setCreating(false);
    }
  }

  async function handlePatch(id: string, patch: Record<string, unknown>, label: string) {
    setBusyId(id);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { error?: string; user?: Partial<AdminUserRow> };
      if (!res.ok) {
        setStatusMessage({ ok: false, text: data.error ?? "Update failed." });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data.user } : u)));
      setStatusMessage({ ok: true, text: label });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUser(id: string, email: string) {
    setBusyId(id);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMessage({ ok: false, text: data.error ?? "Could not delete admin." });
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setStatusMessage({ ok: true, text: `Deleted account ${email}.` });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {statusMessage && (
        <div
          role={statusMessage.ok ? "status" : "alert"}
          className={`rounded-[4px] border p-3 text-sm ${
            statusMessage.ok
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Owner-only Admin Management */}
      <section className="rounded-[4px] border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
              OWNER GOVERNANCE (.ENV OWNER_EMAIL)
            </span>
            <h2 className="mt-1 font-serif text-2xl text-foreground">
              Site Owner &amp; Administrators ({admins.length})
            </h2>
          </div>
          {!isOwner && (
            <span className="rounded-[2px] border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted uppercase">
              Read-only · Only Owner can create or delete admins
            </span>
          )}
        </div>

        {isOwner && (
          <form onSubmit={handleCreateAdmin} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="admin@iiitl.ac.in"
              className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              placeholder="Full Name (for new user)"
              className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Password (blank = email setup link)"
              className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            />
            <select
              value={adminMemberRole}
              onChange={(e) => setAdminMemberRole(e.target.value as MemberRole)}
              className="rounded-[4px] border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="faculty">Faculty</option>
              <option value="alumni">Alumni</option>
              <option value="student">Student</option>
            </select>
            <button
              type="submit"
              disabled={creating}
              className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {creating ? "Saving..." : "+ Create / Promote Admin"}
            </button>
          </form>
        )}

        <div className="mt-5 divide-y divide-border rounded-[4px] border border-border bg-background">
          {admins.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{a.name || a.email}</span>
                  <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold text-accent uppercase">
                    {a.role === "owner" ? "OWNER (.ENV)" : "ADMIN"}
                  </span>
                  {a.memberRole && (
                    <span className="rounded-[2px] border border-border px-2 py-0.5 font-mono text-[10px] text-brand uppercase">
                      {a.memberRole}
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs text-muted">{a.email}</div>
              </div>

              {isOwner && a.role === "admin" && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() =>
                      handlePatch(a.id, { role: "user" }, `Revoked admin privileges from ${a.email}.`)
                    }
                    className="cursor-pointer rounded-[2px] border border-border px-3 py-1 font-mono text-xs text-foreground hover:bg-surface disabled:opacity-50"
                  >
                    Revoke Admin
                  </button>
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => handleDeleteUser(a.id, a.email)}
                    className="cursor-pointer rounded-[2px] border border-accent/40 bg-accent/10 px-3 py-1 font-mono text-xs text-accent hover:bg-accent/20 disabled:opacity-50"
                  >
                    Delete Admin
                  </button>
                </div>
              )}
            </div>
          ))}
          {admins.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-muted">
              No database admins created yet. Configure OWNER_EMAIL in .env to manage admins.
            </div>
          )}
        </div>
      </section>

      {/* Member Directory & Verification Queue */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: "All Members" },
                { key: "pending", label: `Pending Requests (${pendingCount})` },
                { key: "student", label: "Students" },
                { key: "alumni", label: "Alumni" },
                { key: "faculty", label: "Faculty" },
                { key: "admins", label: "Admins" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
                  filter === tab.key
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-foreground hover:border-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, roll no..."
            className="w-full rounded-[4px] border border-border bg-background px-3 py-1.5 text-sm sm:w-64"
          />
        </div>

        <div className="overflow-x-auto rounded-[4px] border border-border bg-background">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface font-mono text-[11px] font-semibold text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role &amp; Cohort</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{u.name || "Unnamed"}</div>
                    <div className="font-mono text-xs text-muted">{u.email}</div>
                    {u.rollNumber && (
                      <div className="font-mono text-[11px] text-brand">{u.rollNumber}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[2px] border border-border bg-surface px-2 py-0.5 font-mono uppercase">
                        {u.memberRole ?? "unassigned"}
                      </span>
                      {u.role !== "user" && (
                        <span className="rounded-[2px] bg-accent/10 px-2 py-0.5 font-mono font-semibold text-accent uppercase">
                          {u.role}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-muted">
                      {[u.branch, u.graduationYear, u.department, u.designation]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <span
                      className={`inline-block rounded-[2px] px-2 py-0.5 uppercase ${
                        u.verificationStatus === "verified"
                          ? "bg-status-active/10 text-status-active"
                          : u.verificationStatus === "pending"
                            ? "bg-brand/10 text-brand"
                            : "bg-accent/10 text-accent"
                      }`}
                    >
                      {u.verificationStatus}
                    </span>
                    <div className="mt-1 text-[11px] text-muted">{u.verificationMethod}</div>
                    {u.pendingClaim && (
                      <div className="mt-1.5 rounded-[2px] border border-brand/30 bg-brand/5 p-1.5 text-[11px]">
                        <div className="font-semibold text-brand">
                          Claiming: {u.pendingClaim.name}
                          {u.pendingClaim.batch ? ` (${u.pendingClaim.batch})` : ""}
                        </div>
                        {u.pendingClaim.linkedinUrl && (
                          <a
                            href={u.pendingClaim.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand underline"
                          >
                            LinkedIn ↗
                          </a>
                        )}
                      </div>
                    )}
                    {u.verificationNote && (
                      <div className="mt-1 max-w-xs text-[11px] text-muted">
                        Note: {u.verificationNote}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!( !isOwner && (u.role === "admin" || u.role === "owner") ) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(u.verificationStatus !== "verified" || Boolean(u.pendingClaim)) && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() =>
                              handlePatch(
                                u.id,
                                { verificationStatus: "verified" },
                                u.pendingClaim
                                  ? `Approved directory claim & verified ${u.email}.`
                                  : `Verified ${u.email}.`
                              )
                            }
                            className="cursor-pointer rounded-[2px] bg-brand px-2.5 py-1 font-mono text-[11px] text-white hover:bg-brand-700 disabled:opacity-50"
                          >
                            {u.pendingClaim ? "Approve Claim & Verify" : "Verify"}
                          </button>
                        )}
                        {u.pendingClaim ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() =>
                              handlePatch(
                                u.id,
                                { rejectClaim: true },
                                `Rejected directory claim for ${u.email}.`
                              )
                            }
                            className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-[11px] text-muted hover:text-foreground disabled:opacity-50"
                          >
                            Reject Claim
                          </button>
                        ) : (
                          u.verificationStatus !== "rejected" &&
                          u.role !== "owner" && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                handlePatch(
                                  u.id,
                                  { verificationStatus: "rejected" },
                                  `Marked ${u.email} as rejected.`
                                )
                              }
                              className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 font-mono text-[11px] text-muted hover:text-foreground disabled:opacity-50"
                            >
                              Reject
                            </button>
                          )
                        )}
                        {isOwner && u.role === "user" && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() =>
                              handlePatch(
                                u.id,
                                { role: "admin" },
                                `Promoted ${u.email} to admin.`
                              )
                            }
                            className="cursor-pointer rounded-[2px] border border-accent/40 px-2.5 py-1 font-mono text-[11px] text-accent hover:bg-accent/10 disabled:opacity-50"
                          >
                            Make Admin
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted">
                    No matching member accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
