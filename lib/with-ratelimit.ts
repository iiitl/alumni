import { NextRequest, NextResponse } from "next/server";
import { clientIpKey } from "@/lib/client-ip";
import { limit, type RateLimitConfig } from "@/lib/ratelimit";

/**
 * A request path as the router matches it. `/api/exampl%65` reaches the same
 * route as `/api/example`, so it has to count in the same bucket.
 */
export function routePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

type Options = Partial<RateLimitConfig> & {
  /**
   * What the limit is counted under, together with the client's IP. Defaults
   * to the request path. Set it on a route with dynamic segments, where every
   * path would otherwise get a bucket of its own.
   */
  key?: string;
};

/**
 * Wraps a Next.js API route handler to apply rate limiting per client IP, on
 * top of the site-wide limits in `proxy.ts`. Defaults to 5 requests a minute.
 *
 * @example
 * export const POST = withRateLimit(async (req: NextRequest) => {
 *   // Create logic
 *   return Response.json({ success: true });
 * });
 *
 * // In app/api/posts/[id]/route.ts: one bucket for all posts, 10 a minute.
 * export const DELETE = withRateLimit(
 *   async (req: NextRequest) => {
 *     // Delete logic
 *     return Response.json({ success: true });
 *   },
 *   { key: "posts:delete", maxRequests: 10, window: "1 m" }
 * );
 */
export function withRateLimit<T extends unknown[]>(
  handler: (req: NextRequest, ...args: T) => Promise<Response> | Response,
  { key, maxRequests = 5, window = "1 m", store }: Options = {}
) {
  return async (req: NextRequest, ...args: T) => {
    const identifier = `${key ?? routePath(req.nextUrl.pathname)}:${clientIpKey(req.headers)}`;

    const { success, retryAfter } = await limit(identifier, { maxRequests, window, store });

    if (!success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": retryAfter.toString() } }
      );
    }

    return handler(req, ...args);
  };
}
