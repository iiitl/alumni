import { NextRequest, NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin";
import { requeueStaleScrapeEntries } from "@/lib/scrape-queue";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";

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
