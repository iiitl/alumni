import { NextRequest, NextResponse } from "next/server";
import { requeueStaleScrapeEntries } from "@/app/api/admin/alumni/requeue-stale/route";

/**
 * Scheduled refresh endpoint for Phase 2 ("Old profiles are refreshed on a schedule").
 * Trigger via Vercel Cron or external scheduler with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") ?? "";
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requeued = await requeueStaleScrapeEntries(90);
  return NextResponse.json({ success: true, requeued, olderThanDays: 90 });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
