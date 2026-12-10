import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import AuditLog from "@/models/AuditLog";

export const metadata: Metadata = {
  title: "Audit logs",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AuditLogPage() {
  const admin = await getAdmin();
  if (!admin) {
    return (
      <div className="rounded-[4px] border border-accent/30 bg-accent/10 p-8 text-center">
        <h1 className="font-serif text-2xl text-accent">403 - Forbidden</h1>
        <p className="mt-2 text-sm text-muted">
          You must be an administrator or owner to view the audit logs.
        </p>
      </div>
    );
  }

  await connectDB();

  const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
            SECURITY LEDGER
          </span>
          <h1 className="mt-1 font-serif text-3xl font-normal text-foreground">
            System Audit Logs
          </h1>
        </div>
        <span className="rounded-[2px] border border-border bg-surface px-3 py-1 font-mono text-[11px] font-semibold text-foreground uppercase">
          Showing latest {logs.length} entries
        </span>
      </div>

      <div className="overflow-x-auto rounded-[4px] border border-border bg-background">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface font-mono text-[11px] font-semibold tracking-[0.55px] text-muted uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">Timestamp</th>
              <th scope="col" className="px-4 py-3">Action</th>
              <th scope="col" className="px-4 py-3">Actor (Session)</th>
              <th scope="col" className="px-4 py-3">Target</th>
              <th scope="col" className="px-4 py-3">Changes</th>
              <th scope="col" className="px-4 py-3">IP &amp; Agent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log._id.toString()} className="hover:bg-surface/40">
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                  {log.action}
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="font-medium text-foreground">
                    {log.actorEmail ?? log.actorId?.toString()}
                  </div>
                  <span className="inline-block rounded-[2px] border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-brand uppercase">
                    {log.actorRole ?? "admin"}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  <span className="rounded-[2px] bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground uppercase">
                    {log.targetType}
                  </span>
                  <div className="mt-1 font-mono text-[11px] text-muted">
                    {String(log.targetId)}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {log.diff && Object.keys(log.diff).length > 0 ? (
                    <pre className="max-w-xs overflow-x-auto rounded-[2px] border border-border bg-surface p-2 font-mono text-[11px] whitespace-pre-wrap text-foreground">
                      {JSON.stringify(log.diff, null, 2)}
                    </pre>
                  ) : (
                    <span className="text-xs text-muted italic">None</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  <div className="font-mono">{log.ip}</div>
                  <div className="max-w-[200px] truncate" title={log.userAgent}>
                    {log.userAgent}
                  </div>
                </td>
              </tr>
            ))}

            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted">
                  No audit logs recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
