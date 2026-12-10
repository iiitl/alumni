import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { GIVING_PAGE_ID } from "@/lib/giving";
import { parseGivingInput } from "@/lib/giving-input";
import { withRateLimit } from "@/lib/with-ratelimit";
import { logAudit } from "@/utils/auditLogger";
import GivingPage from "@/models/GivingPage";

/** Replaces the Give Back page's content with what the admin editor sends. */
export const PUT = withRateLimit(
  async (req: NextRequest) => {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const parsed = parseGivingInput(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { sections } = parsed.value;

    await connectDB();
    const before = await GivingPage.findById(GIVING_PAGE_ID).select("sections").lean();
    await GivingPage.updateOne(
      { _id: GIVING_PAGE_ID },
      { $set: { sections, updatedBy: admin.id } },
      { upsert: true }
    );

    await logAudit({
      req,
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "UPDATE_GIVING_PAGE",
      targetType: "GivingPage",
      targetId: GIVING_PAGE_ID,
      diff: {
        sectionTitles: {
          from: (before?.sections ?? []).map((s) => s.title),
          to: sections.map((s) => s.title),
        },
      },
    });

    return NextResponse.json({ success: true, content: { sections } });
  },
  { key: "admin:giving", maxRequests: 20, window: "1 m" }
);
