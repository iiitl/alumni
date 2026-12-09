import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { limit, limitLocally } from "@/lib/ratelimit";

const MINUTE = 60_000;
/** The start of a one-minute window, so the tests control where in it they are. */
const T0 = 1_000 * MINUTE;

describe("limitLocally", () => {
  it("allows up to the maximum, then blocks until the window ends", () => {
    const config = { maxRequests: 3, window: "1 m" } as const;
    for (let i = 0; i < 3; i++) {
      assert.equal(limitLocally("basic", config, T0 + i).success, true);
    }
    const blocked = limitLocally("basic", config, T0 + 10_000);
    assert.equal(blocked.success, false);
    assert.equal(blocked.remaining, 0);
    assert.equal(blocked.retryAfter, 50);
  });

  it("counts each key on its own", () => {
    const config = { maxRequests: 1, window: "1 m" } as const;
    assert.equal(limitLocally("key-a", config, T0).success, true);
    assert.equal(limitLocally("key-a", config, T0).success, false);
    assert.equal(limitLocally("key-b", config, T0).success, true);
  });

  it("reports how many requests are left", () => {
    const config = { maxRequests: 5, window: "1 m" } as const;
    assert.equal(limitLocally("remaining", config, T0).remaining, 4);
    assert.equal(limitLocally("remaining", config, T0).remaining, 3);
  });

  it("still counts the previous window at the start of the next one", () => {
    const config = { maxRequests: 10, window: "1 m" } as const;
    for (let i = 0; i < 10; i++) limitLocally("sliding", config, T0 + 59_000);
    // A new window has begun, but all of the last minute still counts.
    assert.equal(limitLocally("sliding", config, T0 + MINUTE).success, false);
    // Half a minute in, half of it has slid out: 5 more fit, not 10.
    for (let i = 0; i < 5; i++) {
      assert.equal(limitLocally("sliding", config, T0 + MINUTE + 30_000).success, true);
    }
    assert.equal(limitLocally("sliding", config, T0 + MINUTE + 30_000).success, false);
  });

  it("forgets a key after a quiet window", () => {
    const config = { maxRequests: 1, window: "1 m" } as const;
    assert.equal(limitLocally("quiet", config, T0).success, true);
    assert.equal(limitLocally("quiet", config, T0 + 2 * MINUTE).success, true);
  });

  it("keeps a key that is still in use through a flood of other keys", () => {
    const hourly = { maxRequests: 1, window: "1 h" } as const;
    assert.equal(limitLocally("in-use", hourly, T0).success, true);
    // More new keys than the store holds: the oldest unused ones make room.
    for (let i = 0; i < 25_000; i++) {
      limitLocally(`flood-${i}`, { maxRequests: 5, window: "1 m" }, T0 + i);
      if (i % 1000 === 0) assert.equal(limitLocally("in-use", hourly, T0 + i).success, false);
    }
    assert.equal(limitLocally("in-use", hourly, T0 + 25_000).success, false);
  });

  it("accepts every window unit, with or without a space", () => {
    for (const window of ["500 ms", "10s", "15m", "1 h", "1d"] as const) {
      assert.equal(limitLocally(`unit-${window}`, { maxRequests: 1, window }).success, true);
    }
  });
});

describe("limit", () => {
  it("still limits when Redis isn't configured, instead of letting everything through", async () => {
    assert.equal(process.env.UPSTASH_REDIS_REST_URL, undefined);
    const config = { maxRequests: 2, window: "1 m" } as const;
    assert.equal((await limit("no-redis", config)).success, true);
    assert.equal((await limit("no-redis", config)).success, true);
    const third = await limit("no-redis", config);
    assert.equal(third.success, false);
    assert.ok(third.retryAfter >= 1);
  });
});
