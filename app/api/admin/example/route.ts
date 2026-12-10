import { NextResponse } from "next/server";

// Disabled demo route per roadmap Phase 0 (left as 410 Gone because shell deletion is unavailable).
export function POST() {
  return NextResponse.json({ error: "Demo endpoint removed" }, { status: 410 });
}

export function GET() {
  return NextResponse.json({ error: "Demo endpoint removed" }, { status: 410 });
}
