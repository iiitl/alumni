import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const redisClient = (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  : null;

type Unit = 'ms' | 's' | 'm' | 'h' | 'd';
type Duration = `${number} ${Unit}` | `${number}${Unit}`;

export interface RateLimitConfig {
  maxRequests: number;
  window: Duration;
  /**
   * Where the requests are counted.
   *
   * - `"shared"` (default): in Redis, so the limit holds across every server
   *   instance. If Redis is missing or failing, falls back to `"local"`.
   * - `"local"`: in this server's memory. Free and instant, but each instance
   *   counts on its own, so the real limit is higher when several are running.
   *   For high-volume limits where an approximate count is enough.
   */
  store?: 'shared' | 'local';
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  /** When the current window ends, in ms since the epoch. */
  reset: number;
  /** Seconds to wait before trying again. 0 when the request was allowed. */
  retryAfter: number;
}

const UNIT_MS: Record<Unit, number> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

function windowMs(window: Duration): number {
  const match = /^(\d+) ?(ms|s|m|h|d)$/.exec(window);
  if (!match) throw new Error(`Invalid rate limit window: ${window}`);
  return Number(match[1]) * UNIT_MS[match[2] as Unit];
}

/** One key's counts: the window it is in now, and the one before. */
type LocalWindow = { start: number; size: number; count: number; previous: number };

const localWindows = new Map<string, LocalWindow>();

/** Caps the memory the local store can use, whatever keys are thrown at it. */
const LOCAL_MAX_KEYS = 20_000;

/**
 * Makes room once the store is full: drops the keys whose windows are over,
 * and if that isn't enough, the ones unused for longest (a Map iterates in
 * insertion order, and every use moves its key to the end). It clears a tenth
 * of the store beyond what is needed, so a flood of new keys triggers this
 * once per couple of thousand keys, not once per key.
 */
function pruneLocalWindows(now: number) {
  for (const [id, entry] of localWindows) {
    if (now >= entry.start + 2 * entry.size) localWindows.delete(id);
  }
  const target = LOCAL_MAX_KEYS * 0.9;
  for (const id of localWindows.keys()) {
    if (localWindows.size <= target) break;
    localWindows.delete(id);
  }
}

/**
 * Sliding-window limit kept in this server's memory. The previous window's
 * count is weighted by how much of it still overlaps the last `window`, the
 * same approximation Upstash's sliding window uses.
 *
 * @param now - The current time in ms; only passed in by tests.
 */
export function limitLocally(key: string, config: RateLimitConfig, now = Date.now()): RateLimitResult {
  const size = windowMs(config.window);
  const start = Math.floor(now / size) * size;
  const id = `${config.maxRequests}:${size}:${key}`;

  let entry = localWindows.get(id);
  if (!entry || entry.start !== start) {
    const previous = entry && entry.start === start - size ? entry.count : 0;
    entry = { start, size, count: 0, previous };
  }
  // Re-inserted on every use, which keeps the Map ordered by last use.
  localWindows.delete(id);
  localWindows.set(id, entry);
  if (localWindows.size > LOCAL_MAX_KEYS) pruneLocalWindows(now);

  const reset = start + size;
  const used = entry.previous * (1 - (now - start) / size) + entry.count;
  if (used >= config.maxRequests) {
    return {
      success: false,
      limit: config.maxRequests,
      remaining: 0,
      reset,
      retryAfter: Math.max(1, Math.ceil((reset - now) / 1000)),
    };
  }

  entry.count += 1;
  return {
    success: true,
    limit: config.maxRequests,
    remaining: Math.max(0, Math.floor(config.maxRequests - used - 1)),
    reset,
    retryAfter: 0,
  };
}

const ratelimitCache = new Map<string, Ratelimit>();

/** Past this, a slow Redis call is given up on and the request is counted locally. */
const REDIS_TIMEOUT_MS = 1000;

/**
 * After Redis fails or times out this many times in a row, it is left alone
 * for a while and requests are counted locally. Otherwise every request
 * during an outage would wait out the timeout before being served. One slow
 * answer alone doesn't do it: switching to local counts forgets what Redis
 * has counted, so that is kept for real outages.
 */
const REDIS_FAILURES_BEFORE_PAUSE = 3;
const REDIS_PAUSE_MS = 30_000;

let redisFailures = 0;
let redisDownUntil = 0;

function noteRedisFailure() {
  redisFailures += 1;
  if (redisFailures >= REDIS_FAILURES_BEFORE_PAUSE) {
    redisFailures = 0;
    redisDownUntil = Date.now() + REDIS_PAUSE_MS;
  }
}

function sharedLimiter(redis: Redis, config: RateLimitConfig): Ratelimit {
  // Retrieve existing rate limiter from cache, or create and cache a new one for this config
  const cacheKey = `${config.maxRequests}-${config.window}`;
  let ratelimit = ratelimitCache.get(cacheKey);

  if (!ratelimit) {
    ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(config.maxRequests, config.window),
      // Off on purpose. With analytics the library also records every
      // identifier it sees, once per hour, in sorted sets that never expire
      // (about 140 bytes each), which would slowly fill a small Redis and let
      // anyone with many addresses fill it fast. It also doubles the commands
      // per request. The counters themselves expire on their own.
      analytics: false,
      timeout: REDIS_TIMEOUT_MS,
    });
    ratelimitCache.set(cacheKey, ratelimit);
  }
  return ratelimit;
}

/** Logs at most once a minute per message, so an outage or an attack can't flood the logs. */
const lastLogged = new Map<string, number>();

function logOccasionally(severity: 'WARNING' | 'ERROR', event: string, message: string, error?: unknown) {
  const now = Date.now();
  if (now - (lastLogged.get(event) ?? 0) < 60_000) return;
  lastLogged.set(event, now);
  console[severity === 'ERROR' ? 'error' : 'warn']({
    severity,
    event,
    message,
    ...(error === undefined ? {} : { error }),
  });
}

/**
 * Counts one request against `key` and says whether it is within the limit.
 *
 * Never lets a request through uncounted: without Redis credentials, when
 * Redis is unreachable and when it is too slow, the request is counted in this
 * server's memory instead (see {@link RateLimitConfig.store}).
 *
 * @param key - What is being limited, e.g. `login_ip_203.0.113.7`.
 * @param config - How many requests are allowed in which window.
 */
export async function limit(key: string, config: RateLimitConfig): Promise<RateLimitResult> {
  if (config.store === 'local') return limitLocally(key, config);

  if (!redisClient) {
    logOccasionally(
      'WARNING',
      'RATE_LIMIT_REDIS_MISSING',
      'UPSTASH_REDIS credentials are missing: rate limits are counted in memory, separately on each server instance.'
    );
    return limitLocally(key, config);
  }

  if (Date.now() < redisDownUntil) return limitLocally(key, config);

  let result;
  try {
    result = await sharedLimiter(redisClient, config).limit(key);
  } catch (error) {
    noteRedisFailure();
    logOccasionally('ERROR', 'RATE_LIMIT_REDIS_FAILED', 'Rate limiting fell back to memory: Redis failed.', error);
    return limitLocally(key, config);
  }

  // The library answers "allowed" when Redis takes too long. Count locally instead.
  if (result.reason === 'timeout') {
    noteRedisFailure();
    logOccasionally('ERROR', 'RATE_LIMIT_REDIS_FAILED', 'Rate limiting fell back to memory: Redis timed out.');
    return limitLocally(key, config);
  }

  redisFailures = 0;

  // A key that keeps hitting its limit is worth a log line. Skipped when the
  // library's own cache blocked the request, so a flood of blocked requests
  // costs no Redis commands at all.
  if (!result.success && result.reason !== 'cacheBlock') {
    try {
      const breachKey = `breach_count:${key}`;

      const pipeline = redisClient.pipeline();
      pipeline.incr(breachKey);
      pipeline.expire(breachKey, 3600);

      const results = await pipeline.exec();
      const breachCount = results[0] as number;

      if (breachCount === 3) {
        console.log({
          severity: 'WARNING',
          event: 'CONSISTENT_RATE_LIMIT_BREACH',
          target: key,
          message: `Key breached rate limits ${breachCount} times within the hour.`,
        });
      }
    } catch (error) {
      logOccasionally('ERROR', 'RATE_LIMIT_BREACH_COUNT_FAILED', 'Could not record a rate limit breach.', error);
    }
  }

  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
    // Calculate standard Retry-After in seconds
    retryAfter: result.success ? 0 : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
  };
}
