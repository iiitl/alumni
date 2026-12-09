import { gunzipSync, gzipSync } from "node:zlib";
import { noteRedisFailure, noteRedisSuccess, redis, redisIsUsable } from "@/lib/redis";

export type CacheOptions = {
  /** How long this server reuses a value without asking anyone. */
  localSeconds: number;
  /** How long the value stays in Redis for the other servers to reuse. */
  sharedSeconds: number;
  /**
   * Values that take more than this in Redis (compressed) aren't put there;
   * they are still reused in memory. Redis is small, so this keeps one cached
   * value from crowding out the sign-up and rate limit data.
   */
  maxStoredBytes?: number;
};

/** The part of Redis the cache needs. Tests pass their own. */
export type SharedStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, seconds: number): Promise<void>;
  del(key: string): Promise<void>;
  /** False while the store is known to be failing, so callers don't wait on it. */
  usable?(): boolean;
  /** Told when a call failed or timed out. */
  failed?(): void;
  /** Told when a call answered in time. */
  succeeded?(): void;
};

/** About 2.5% of a 30 MB instance, and under Upstash's 1 MB limit per request. */
const DEFAULT_MAX_STORED_BYTES = 768 * 1024;

/** A Redis call slower than this is given up on and the value is loaded directly. */
const STORE_TIMEOUT_MS = 800;

/** After the loader fails, the last value is served for this long before trying again. */
const RETRY_LOAD_AFTER_MS = 10_000;

/** A cached value is refused when it unpacks to more than this: it isn't ours. */
const MAX_UNPACKED_BYTES = 16 * 1024 * 1024;

const PACKED = "gz1:";
const NAME = /^[a-z0-9][a-z0-9:_-]{0,63}$/;

function pack(value: unknown): string {
  return PACKED + gzipSync(JSON.stringify(value)).toString("base64");
}

function unpack(stored: string): unknown {
  if (!stored.startsWith(PACKED)) throw new Error("Cached value has an unknown format.");
  const json = gunzipSync(Buffer.from(stored.slice(PACKED.length), "base64"), {
    maxOutputLength: MAX_UNPACKED_BYTES,
  });
  return JSON.parse(json.toString("utf8"));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Redis took longer than ${ms} ms.`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

type Entry = { value: unknown; freshUntil: number };

/**
 * Builds a two-level cache for a handful of expensive, public query results.
 *
 * A value is first looked for in this server's memory, then in Redis, and only
 * then loaded. So a busy server asks Redis once per `localSeconds`, and all
 * servers together ask the database about once per `sharedSeconds`, however
 * many requests arrive. A value can therefore be up to
 * `sharedSeconds + localSeconds` old.
 *
 * Redis is optional at every step: when it is missing, slow, failing or full,
 * values are loaded directly and reused in memory.
 *
 * Names must be fixed strings from the code, never built from user input:
 * every name is a key in Redis and an entry in memory.
 */
export function createCache(store: SharedStore | null, now: () => number = Date.now) {
  const memory = new Map<string, Entry>();
  const inFlight = new Map<string, Promise<unknown>>();

  const keyFor = (name: string) => `cache:${name}`;
  const storeUsable = () => store !== null && (store.usable?.() ?? true);

  function warn(event: string, name: string, error: unknown) {
    console.warn({ severity: "WARNING", event, cache: name, error });
  }

  /** The value from Redis, "miss" when it has none, or "failed" when it couldn't be asked. */
  async function readShared(name: string): Promise<{ value: unknown } | "miss" | "failed"> {
    if (!store || !storeUsable()) return "failed";
    let stored: string | null;
    try {
      stored = await withTimeout(store.get(keyFor(name)), STORE_TIMEOUT_MS);
      store.succeeded?.();
    } catch (error) {
      store.failed?.();
      warn("CACHE_READ_FAILED", name, error);
      return "failed";
    }
    if (stored === null) return "miss";
    try {
      return { value: unpack(stored) };
    } catch (error) {
      warn("CACHE_VALUE_UNREADABLE", name, error);
      return "miss";
    }
  }

  async function writeShared(name: string, value: unknown, options: CacheOptions) {
    if (!store || !storeUsable()) return;
    const packed = pack(value);
    if (packed.length > (options.maxStoredBytes ?? DEFAULT_MAX_STORED_BYTES)) {
      warn("CACHE_VALUE_TOO_LARGE", name, `${packed.length} bytes: kept in memory only.`);
      return;
    }
    try {
      await withTimeout(store.set(keyFor(name), packed, options.sharedSeconds), STORE_TIMEOUT_MS);
      store.succeeded?.();
    } catch (error) {
      store.failed?.();
      warn("CACHE_WRITE_FAILED", name, error);
    }
  }

  async function refresh<T>(
    name: string,
    options: CacheOptions,
    load: () => Promise<T>,
    stale: Entry | undefined
  ): Promise<T> {
    const shared = await readShared(name);
    if (typeof shared === "object") {
      memory.set(name, { value: shared.value, freshUntil: now() + options.localSeconds * 1000 });
      return shared.value as T;
    }

    let value: T;
    try {
      value = await load();
    } catch (error) {
      // The database is having a bad moment: keep showing the last value.
      if (!stale) throw error;
      warn("CACHE_LOAD_FAILED_SERVING_STALE", name, error);
      memory.set(name, { value: stale.value, freshUntil: now() + RETRY_LOAD_AFTER_MS });
      return stale.value as T;
    }

    memory.set(name, { value, freshUntil: now() + options.localSeconds * 1000 });
    // Redis just failed to answer: don't make this request wait for it twice.
    if (shared !== "failed") await writeShared(name, value, options);
    return value;
  }

  /**
   * Returns the cached value for `name`, loading it with `load` when nobody
   * has a fresh one. Concurrent calls share one load.
   *
   * The value must survive JSON (plain objects, arrays, strings, numbers) and
   * is shared between callers: treat it as read-only.
   */
  async function cached<T>(name: string, options: CacheOptions, load: () => Promise<T>): Promise<T> {
    if (!NAME.test(name)) throw new Error(`Invalid cache name: ${name}`);

    const entry = memory.get(name);
    if (entry && now() < entry.freshUntil) return entry.value as T;

    let pending = inFlight.get(name);
    if (!pending) {
      pending = refresh(name, options, load, entry).finally(() => inFlight.delete(name));
      inFlight.set(name, pending);
    }
    return pending as Promise<T>;
  }

  /**
   * Drops a cached value here and in Redis, so the next request loads it
   * again. Other servers may keep their copy for up to `localSeconds`.
   */
  async function forget(name: string): Promise<void> {
    memory.delete(name);
    if (!store || !storeUsable()) return;
    try {
      await withTimeout(store.del(keyFor(name)), STORE_TIMEOUT_MS);
    } catch (error) {
      store.failed?.();
      warn("CACHE_FORGET_FAILED", name, error);
    }
  }

  return { cached, forget };
}

const upstash = redis;

const sharedStore: SharedStore | null = upstash && {
  get: (key) => upstash.get<string>(key),
  set: async (key, value, seconds) => {
    await upstash.set(key, value, { ex: seconds });
  },
  del: async (key) => {
    await upstash.del(key);
  },
  usable: () => redisIsUsable(),
  failed: () => noteRedisFailure(),
  succeeded: () => noteRedisSuccess(),
};

/** The app's cache: memory first, then Redis. See {@link createCache}. */
export const { cached, forget } = createCache(sharedStore);
