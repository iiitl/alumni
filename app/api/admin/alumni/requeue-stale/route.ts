import { NextRequest, NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin";
import { getMongoClient } from "@/lib/mongodb";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";

export async function requeueStaleScrapeEntries(olderThanDays: number) {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  const db = (await getMongoClient()).db();
  const result = await db.collection("scrape_queue").updateMany(
    { state: "done", doneAt: { $lt: cutoff } },
    { $set: { state: "queued", attempts: 0 } }
  );
  return result.modifiedCount;
}

export const POST = withRateLimit(
  async (req: NextRequest) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let days = 90;
    try {
      const body = (await req.json()) as { olderThanDays?: unknown };
      if (typeof body.olderThanDays === "number" && body.olderThanDays >= 1 && body.olderThanDays <= 3650) {
        days = Math.floor(body.olderThanDays);
      }
    } catch {
      // use default 90 days
    }

    const requeued = await requeueStaleScrapeEntries(days);

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "REQUEUE_STALE_ALUMNI",
      targetType: "ScrapeQueue",
      targetId: "scrape_queue",
      diff: { olderThanDays: days, requeuedCount: requeued },
    });

    return NextResponse.json({ success: true, requeued, olderThanDays: days });
  },
  { key: "admin:alumni:requeue", maxRequests: 10, window: "1 m" }
);
