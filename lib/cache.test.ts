import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCache, type SharedStore } from "@/lib/cache";

const OPTIONS = { localSeconds: 30, sharedSeconds: 150 };

/** A stand-in for Redis that counts its calls and can be made to fail. */
function fakeStore() {
  const data = new Map<string, string>();
  const calls = { get: 0, set: 0, del: 0, failed: 0 };
  let broken = false;
  const store: SharedStore = {
    async get(key) {
      calls.get += 1;
      if (broken) throw new Error("redis is down");
      return data.get(key) ?? null;
    },
    async set(key, value) {
      calls.set += 1;
      if (broken) throw new Error("redis is down");
      data.set(key, value);
    },
    async del(key) {
      calls.del += 1;
      data.delete(key);
    },
    failed() {
      calls.failed += 1;
    },
  };
  return { store, data, calls, breakIt: () => (broken = true) };
}

/** A loader that counts how often it ran and returns a new value each time. */
function counter() {
  let runs = 0;
  return {
    load: async () => ({ version: ++runs }),
    get runs() {
      return runs;
    },
  };
}

function clock(start = 1_000_000) {
  let now = start;
  return { now: () => now, advance: (seconds: number) => (now += seconds * 1000) };
}

describe("cached", () => {
  it("loads once and then answers from memory", async () => {
    const { store, calls } = fakeStore();
    const { cached } = createCache(store);
    const source = counter();

    assert.deepEqual(await cached("list", OPTIONS, source.load), { version: 1 });
    assert.deepEqual(await cached("list", OPTIONS, source.load), { version: 1 });
    assert.equal(source.runs, 1);
    assert.equal(calls.get, 1, "the second call didn't ask Redis");
    assert.equal(calls.set, 1);
  });

  it("shares one load between calls that arrive together", async () => {
    const { cached } = createCache(fakeStore().store);
    const source = counter();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => cached("list", OPTIONS, source.load))
    );
    assert.equal(source.runs, 1);
    assert.ok(results.every((result) => result.version === 1));
  });

  it("lets a second server reuse what the first one stored", async () => {
    const { store } = fakeStore();
    const first = counter();
    const second = counter();
    await createCache(store).cached("list", OPTIONS, first.load);
    const value = await createCache(store).cached("list", OPTIONS, second.load);
    assert.deepEqual(value, { version: 1 });
    assert.equal(second.runs, 0);
  });

  it("asks Redis again after localSeconds, and the database after it expired there", async () => {
    const { store, data, calls } = fakeStore();
    const time = clock();
    const { cached } = createCache(store, time.now);
    const source = counter();

    await cached("list", OPTIONS, source.load);
    time.advance(31);
    await cached("list", OPTIONS, source.load);
    assert.equal(source.runs, 1, "still in Redis, so not loaded again");
    assert.equal(calls.get, 2);

    // What Redis does by itself once sharedSeconds are over.
    data.clear();
    time.advance(31);
    assert.deepEqual(await cached("list", OPTIONS, source.load), { version: 2 });
  });

  it("keeps different names apart", async () => {
    const { cached } = createCache(fakeStore().store);
    assert.equal(await cached("a", OPTIONS, async () => "A"), "A");
    assert.equal(await cached("b", OPTIONS, async () => "B"), "B");
    assert.equal(await cached("a", OPTIONS, async () => "other"), "A");
  });

  it("works without Redis", async () => {
    const { cached } = createCache(null);
    const source = counter();
    await cached("list", OPTIONS, source.load);
    await cached("list", OPTIONS, source.load);
    assert.equal(source.runs, 1);
  });

  it("loads directly when Redis fails, and reports the failure", async () => {
    const fake = fakeStore();
    fake.breakIt();
    const { cached } = createCache(fake.store);
    const source = counter();
    assert.deepEqual(await cached("list", OPTIONS, source.load), { version: 1 });
    assert.equal(fake.calls.failed, 1);
    assert.equal(fake.calls.set, 0, "no write is attempted right after a failed read");
  });

  it("doesn't touch a store that says it is unusable", async () => {
    const fake = fakeStore();
    const { cached } = createCache({ ...fake.store, usable: () => false });
    await cached("list", OPTIONS, counter().load);
    assert.deepEqual(fake.calls, { get: 0, set: 0, del: 0, failed: 0 });
  });

  it("keeps large values out of Redis but still reuses them in memory", async () => {
    const { store, data } = fakeStore();
    const { cached } = createCache(store);
    let runs = 0;
    const load = async () => {
      runs += 1;
      // Random text doesn't compress, so this stays large.
      return Array.from({ length: 400 }, () => Math.random().toString(36));
    };
    await cached("big", { ...OPTIONS, maxStoredBytes: 1000 }, load);
    await cached("big", { ...OPTIONS, maxStoredBytes: 1000 }, load);
    assert.equal(data.size, 0);
    assert.equal(runs, 1);
  });

  it("stores values compressed", async () => {
    const { store, data } = fakeStore();
    const rows = Array.from({ length: 500 }, (_, i) => ({ name: `Person ${i}`, branch: "CSE", city: "Lucknow" }));
    await createCache(store).cached("rows", OPTIONS, async () => rows);
    const stored = data.get("cache:rows");
    assert.ok(stored);
    assert.ok(stored.length < JSON.stringify(rows).length / 4, `stored ${stored.length} bytes`);
    assert.deepEqual(await createCache(store).cached("rows", OPTIONS, async () => []), rows);
  });

  it("ignores a value in Redis it can't read, and replaces it", async () => {
    const { store, data } = fakeStore();
    data.set("cache:list", "not what we stored");
    const { cached } = createCache(store);
    assert.deepEqual(await cached("list", OPTIONS, counter().load), { version: 1 });
    assert.ok(data.get("cache:list")?.startsWith("gz1:"));
  });

  it("serves the last value when the loader fails, and tries again soon", async () => {
    const time = clock();
    const { cached } = createCache(null, time.now);
    let healthy = true;
    let runs = 0;
    const load = async () => {
      runs += 1;
      if (!healthy) throw new Error("database is down");
      return `value ${runs}`;
    };

    assert.equal(await cached("list", OPTIONS, load), "value 1");
    healthy = false;
    time.advance(31);
    assert.equal(await cached("list", OPTIONS, load), "value 1");
    assert.equal(runs, 2);

    assert.equal(await cached("list", OPTIONS, load), "value 1");
    assert.equal(runs, 2, "no new attempt within 10 seconds");

    healthy = true;
    time.advance(11);
    assert.equal(await cached("list", OPTIONS, load), "value 3");
  });

  it("passes the loader's error on when there is nothing to fall back to", async () => {
    const { cached } = createCache(null);
    await assert.rejects(
      cached("list", OPTIONS, async () => {
        throw new Error("database is down");
      }),
      /database is down/
    );
    // And the failure isn't cached.
    assert.equal(await cached("list", OPTIONS, async () => "fine"), "fine");
  });

  it("refuses names that could come from user input", async () => {
    const { cached } = createCache(null);
    for (const name of ["", "a b", "search:Ünïcode", "x".repeat(65), "list\n"]) {
      await assert.rejects(cached(name, OPTIONS, async () => 1), /Invalid cache name/);
    }
  });
});

describe("forget", () => {
  it("drops the value here and in Redis", async () => {
    const { store, data } = fakeStore();
    const { cached, forget } = createCache(store);
    const source = counter();
    await cached("list", OPTIONS, source.load);
    await forget("list");
    assert.equal(data.size, 0);
    assert.deepEqual(await cached("list", OPTIONS, source.load), { version: 2 });
  });
});
