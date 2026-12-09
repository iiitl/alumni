import type { NextConfig } from "next";

/**
 * Sent with every response. The Content Security Policy is not here: it needs
 * a fresh nonce per request, so proxy.ts sets it.
 */
const securityHeaders = [
  // Don't let browsers guess a content type other than the one declared.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No other site may show these pages in a frame (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Other sites learn only the origin a visitor came from, never the full URL.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site uses none of these browser features, so nothing embedded in it may either.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  // Pages opened from this site, or that opened it, get no handle on its window.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
