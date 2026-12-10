import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { clientIpKey } from "@/lib/client-ip";
import { limit, type RateLimitConfig } from "@/lib/ratelimit";
import { routePath } from "@/lib/with-ratelimit";

const LIMITS = {
  auth: { maxRequests: 60, window: "1 m", store: "local" },
  api: { maxRequests: 60, window: "1 m", store: "local" },
  action: { maxRequests: 120, window: "1 m", store: "local" },
  page: { maxRequests: 3000, window: "1 m", store: "local" },
} satisfies Record<string, RateLimitConfig>;

const PROTECTED_PAGE_PREFIXES = [
  "/dashboard",
  "/profile",
  "/onboarding",
  "/admin",
  "/messages",
  "/mentorship",
  "/claim",
];

const PROTECTED_API_PREFIXES = [
  "/api/admin",
  "/api/profile",
  "/api/messages",
  "/api/mentorship",
  "/api/alumni/claim",
  "/api/verification",
  "/api/reports",
];

const WRITE_PROTECTED_API_PREFIXES = ["/api/jobs", "/api/events", "/api/gallery"];

function matchesPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function limitFor(request: NextRequest): keyof typeof LIMITS {
  const pathname = routePath(request.nextUrl.pathname);
  if (pathname.startsWith("/api/auth/")) return "auth";
  if (pathname === "/api" || pathname.startsWith("/api/")) return "api";
  if (request.method !== "GET" && request.method !== "HEAD") return "action";
  return "page";
}

function tooManyRequests(request: NextRequest, retryAfter: number) {
  const headers = { "Retry-After": String(retryAfter), "Cache-Control": "no-store" };
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers }
    );
  }
  return new NextResponse("Too many requests. Please wait a minute and try again.", {
    status: 429,
    headers,
  });
}

function withContentSecurityPolicy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const devOnly = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${devOnly}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export async function proxy(request: NextRequest) {
  const name = limitFor(request);
  const { success, retryAfter } = await limit(
    `site_${name}_${clientIpKey(request.headers)}`,
    LIMITS[name]
  );
  if (!success) return tooManyRequests(request, retryAfter);

  const pathname = routePath(request.nextUrl.pathname);
  const isApi = pathname === "/api" || pathname.startsWith("/api/");
  const isWriteMethod = request.method !== "GET" && request.method !== "HEAD";

  const needsAuth =
    matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES) ||
    matchesPrefix(pathname, PROTECTED_API_PREFIXES) ||
    (isWriteMethod && matchesPrefix(pathname, WRITE_PROTECTED_API_PREFIXES));

  if (needsAuth) {
    const session = await auth();
    if (!session?.user?.id) {
      if (isApi) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");
    if (isAdminRoute) {
      const role = session.user.role;
      if (role !== "admin" && role !== "owner") {
        if (isApi) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
  }

  if (name === "auth" || name === "api") return NextResponse.next();
  return withContentSecurityPolicy(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|figma/|[^/]+\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
