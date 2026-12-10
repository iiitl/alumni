import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/rbac";
import { queryDirectoryAlumni } from "@/lib/alumni";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const sp = req.nextUrl.searchParams;

  const rawBatch = sp.get("batch");
  const batch = rawBatch && /^\d{4}$/.test(rawBatch) ? Number(rawBatch) : undefined;
  const rawPage = sp.get("page");
  const page = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const sortParam = sp.get("sort");
  const sort =
    sortParam === "batch_asc" || sortParam === "name_asc" ? sortParam : "batch_desc";

  const result = await queryDirectoryAlumni({
    q: sp.get("q") ?? undefined,
    degree: sp.get("degree") ?? undefined,
    batch,
    branch: sp.get("branch") ?? undefined,
    city: sp.get("city") ?? undefined,
    sort,
    page,
    limit: 12,
    isAuthenticated: Boolean(user),
  });

  return NextResponse.json(result);
}
