import { NextRequest, NextResponse } from "next/server";
import { clientIpKey } from "@/lib/client-ip";
import { limit, type RateLimitConfig } from "@/lib/ratelimit";
import { routePath } from "@/lib/with-ratelimit";

/**
 * Site-wide limits per client IP, as a backstop under everything the app
 * serves. The sensitive flows (sign-in, registration, email verification)
 * keep their own tighter limits per address and per account, counted in
 * Redis; these only stop one source from hammering the site as a whole. They
 * are generous on purpose: a whole campus can sit behind a single IP address.
 *
 * All of them are counted in this server's memory, not in Redis. A backstop
 * doesn't need an exact count across instances, and this way ordinary traffic
 * costs no Redis commands, adds no network call to every request, and can't
 * be used to fill Redis with one key per address.
 */
const LIMITS = {
  /** Auth.js endpoints: Google's sign-in callback, direct password sign-ins. */
  auth: { maxRequests: 60, window: "1 m", store: "local" },
  /** Every other API route. */
  api: { maxRequests: 60, window: "1 m", store: "local" },
  /** Form posts and Server Actions: sign-in, registration, sign-out. */
  action: { maxRequests: 120, window: "1 m", store: "local" },
  /**
   * Page loads. One visit to a page is about 20 requests here, because the
   * router prefetches every link on screen, and those can't be told apart
   * from real page loads safely: a request that only claims to be a prefetch
   * still renders the whole page. So this allows roughly 150 page views a
   * minute per address.
   */
  page: { maxRequests: 3000, window: "1 m", store: "local" },
} satisfies Record<string, RateLimitConfig>;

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

/**
 * Sends the page with a Content Security Policy. Scripts run only when they
 * carry this request's nonce, which Next.js reads from the request header and
 * puts on its own script tags, so markup that slipped into a page can't run
 * code. Everything else is limited to this site, plus what the pages use:
 * profile photos from the image bucket, and Google for sign-in.
 */
function withContentSecurityPolicy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  // React needs eval in development only, to rebuild server stack traces.
  const devOnly = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${devOnly}`,
    // Inline styles are needed for next/image and the few style attributes in the pages.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    // Google: without JavaScript, the sign-in form posts here and is redirected there.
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

  // API responses are JSON or redirects: no page, so no policy to attach.
  if (name === "auth" || name === "api") return NextResponse.next();
  return withContentSecurityPolicy(request);
}

export const config = {
  matcher: [
    /*
     * Everything except the build's own static files, the image optimizer and
     * the files in public/: those in public/figma, and files at the top level
     * (matched by extension). They are cheap to serve and would only add a
     * proxy run per asset. Deeper paths are never skipped, whatever they end
     * in, so /events/anything.png is limited like any other page.
     */
    "/((?!_next/static|_next/image|figma/|[^/]+\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
