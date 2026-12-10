import { Redis } from "@upstash/redis";

/**
 * The one Redis client, or null when the Upstash variables aren't set.
 *
 * The instance is small, so everything kept in it is small and expires on its
 * own. What lives there:
 *
 * | Keys                          | What                                   | Size each  | Expires after        |
 * | ----------------------------- | -------------------------------------- | ---------- | -------------------- |
 * | `@upstash/ratelimit:<id>:<n>` | rate limit counters (lib/ratelimit.ts) | ~100 bytes | two of their windows |
 * | `breach_count:<id>`           | how often a limit was hit              | ~100 bytes | 1 hour               |
 * | `verify_<token>`              | sign-ups waiting for email verification| ~400 bytes | 24 hours             |
 * | `cache:<name>`                | cached query results (lib/cache.ts)    | <= 768 KB  | minutes              |
 *
 * `pnpm redis:usage` prints what an instance really holds. Before adding a new
 * kind of key: give it a TTL, bound how many there can be, and add it here.
 */
export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

/**
 * After Redis fails or times out this many times in a row, it is left alone
 * for a while. Otherwise every request during an outage would wait out a
 * timeout before being served. One slow answer alone doesn't do it: callers
 * fall back to this server's memory, which forgets what Redis had counted, so
 * that is kept for real outages.
 */
const FAILURES_BEFORE_PAUSE = 3;
const PAUSE_MS = 30_000;

let failures = 0;
let pausedUntil = 0;

/** False when Redis isn't configured, or is paused after failing repeatedly. */
export function redisIsUsable(now = Date.now()): boolean {
  return redis !== null && now >= pausedUntil;
}

/** Call when a Redis command failed or timed out. */
export function noteRedisFailure(now = Date.now()): void {
  failures += 1;
  if (failures >= FAILURES_BEFORE_PAUSE) {
    failures = 0;
    pausedUntil = now + PAUSE_MS;
  }
}

/** Call when a Redis command answered in time. */
export function noteRedisSuccess(): void {
  failures = 0;
}
