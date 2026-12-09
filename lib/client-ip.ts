/** Used when no trustworthy address is available: all such requests share one bucket. */
const UNKNOWN_IP = "unknown";

/** Loose shape check, so a forged header can't put arbitrary text into keys and logs. */
const IP_SHAPE = /^[0-9a-f:.]{2,45}$/i;

function clean(value: string | null | undefined): string | null {
  const ip = value?.trim();
  return ip && IP_SHAPE.test(ip) ? ip.toLowerCase() : null;
}

/**
 * The client's IP address, for rate limiting and audit logs.
 *
 * Only the part of the proxy headers that a client can't forge is used:
 *
 * - On Vercel, the platform overwrites `x-real-ip` and `x-forwarded-for` with
 *   the address it saw.
 * - Anywhere else, the reverse proxy in front of the app appends the address
 *   it saw to the end of `x-forwarded-for`. Everything before that came from
 *   the client, so only the last entry is trusted. `x-real-ip` is the
 *   fallback, for proxies that set only that.
 *
 * Without a reverse proxy both headers come straight from the client, so run
 * the app behind one.
 *
 * @param headers - The incoming request headers.
 * @returns The client IP in lowercase, or `"unknown"` when none is present.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = (headers.get("x-forwarded-for") ?? "").split(",");

  if (process.env.VERCEL) {
    return clean(headers.get("x-real-ip")) ?? clean(forwarded[0]) ?? UNKNOWN_IP;
  }
  return clean(forwarded[forwarded.length - 1]) ?? clean(headers.get("x-real-ip")) ?? UNKNOWN_IP;
}

/**
 * The key to rate limit an IP address by.
 *
 * An IPv4 address is its own key. An IPv6 subscriber usually holds a whole /64
 * (2^64 addresses), so IPv6 is limited by that prefix; otherwise one machine
 * could take a new address for every request.
 *
 * @param ip - An address from {@link getClientIp}.
 */
export function ipRateLimitKey(ip: string): string {
  // IPv4, also when written as an IPv4-mapped IPv6 address (::ffff:1.2.3.4).
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (v4) return v4[1];
  if (!ip.includes(":")) return ip;

  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups =
    tail === undefined
      ? start
      : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
  const prefix = groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, ""));
  return `${prefix.join(":")}::/64`;
}

/** {@link getClientIp} and {@link ipRateLimitKey} in one step. */
export function clientIpKey(headers: Headers): string {
  return ipRateLimitKey(getClientIp(headers));
}
