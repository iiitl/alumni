/** Used when no trustworthy address is available: all such requests share one bucket. */
const UNKNOWN_IP = "unknown";

/** Loose shape check, so a forged header can't put arbitrary text into keys and logs. */
const IP_SHAPE = /^[0-9a-f:.]{2,45}$/i;

function clean(value: string | null | undefined): string | null {
  let ip = value?.trim();
  if (!ip) return null;
  // Some proxies add the client's port: "[2001:db8::1]:443", "203.0.113.7:51234".
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(ip);
  if (bracketed) ip = bracketed[1];
  else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.slice(0, ip.lastIndexOf(":"));
  return IP_SHAPE.test(ip) ? ip.toLowerCase() : null;
}

/** The last address in a header that may hold a comma-separated list. */
function lastEntry(value: string | null): string | null {
  if (!value) return null;
  const entries = value.split(",");
  return clean(entries[entries.length - 1]);
}

/**
 * The client's IP address, for rate limiting and audit logs.
 *
 * Any header that a client can set itself must not decide this, or every limit
 * per IP could be dodged by sending a new value each time. So exactly one
 * source is read, the one the infrastructure in front of the app writes:
 *
 * - `CLIENT_IP_HEADER` names it when set, e.g. `cf-connecting-ip` behind
 *   Cloudflare or `x-real-ip` behind an nginx that sets only that. Set it
 *   whenever the default below doesn't describe the setup.
 * - On Vercel, the platform overwrites `x-real-ip` with the address it saw.
 * - Anywhere else, the last entry of `x-forwarded-for`: the reverse proxy in
 *   front of the app appends the address it saw to the end, and everything
 *   before that came from the client.
 *
 * Without a reverse proxy the header comes straight from the client, so run
 * the app behind one. Behind two (a CDN in front of a proxy) the last entry is
 * the CDN's address, shared by all its visitors: set `CLIENT_IP_HEADER`.
 *
 * @param headers - The incoming request headers.
 * @returns The client IP in lowercase, or `"unknown"` when none is present.
 */
export function getClientIp(headers: Headers): string {
  const named = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (named) return lastEntry(headers.get(named)) ?? UNKNOWN_IP;

  if (process.env.VERCEL) {
    const forwarded = (headers.get("x-forwarded-for") ?? "").split(",");
    return clean(headers.get("x-real-ip")) ?? clean(forwarded[0]) ?? UNKNOWN_IP;
  }
  return lastEntry(headers.get("x-forwarded-for")) ?? UNKNOWN_IP;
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
