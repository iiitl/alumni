import { NextRequest, NextResponse } from "next/server";
import { isSignupToken } from "@/lib/auth-utils";

/**
 * Where verification links pointed before they moved to the /verify-email
 * page. Kept so links from emails already sent keep working; it only forwards
 * and creates nothing itself.
 */
export function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!isSignupToken(token)) {
    return NextResponse.redirect(new URL("/login?error=InvalidToken", req.url));
  }
  const page = new URL("/verify-email", req.url);
  page.searchParams.set("token", token);
  return NextResponse.redirect(page);
}
