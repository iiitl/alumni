import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { GIVING_PAGE_ID } from "@/lib/giving";
import { ACCOUNT_FIELDS, parseGivingInput } from "@/lib/giving-input";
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
    const { account, sections } = parsed.value;

    // Each account field is set or removed on its own, so clearing a field in
    // the editor takes it off the page.
    const set: Record<string, unknown> = { sections, updatedBy: admin.id };
    const unset: Record<string, ""> = {};
    for (const field of ACCOUNT_FIELDS) {
      if (account[field]) set[`account.${field}`] = account[field];
      else unset[`account.${field}`] = "";
    }

    await connectDB();
    const before = await GivingPage.findById(GIVING_PAGE_ID).select("account sections").lean();
    await GivingPage.updateOne(
      { _id: GIVING_PAGE_ID },
      { $set: set, ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}) },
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
        account: { from: before?.account ?? {}, to: account },
        sectionTitles: {
          from: (before?.sections ?? []).map((s) => s.title),
          to: sections.map((s) => s.title),
        },
      },
    });

    return NextResponse.json({ success: true, content: { account, sections } });
  },
  { key: "admin:giving", maxRequests: 20, window: "1 m" }
);
