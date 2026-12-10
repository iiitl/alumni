// Shows what the Redis instance holds, by kind of key, against its size limit.
//
//   pnpm redis:usage                     report only, changes nothing
//   pnpm redis:usage --purge-analytics   also deletes the rate limiter's old
//                                        analytics records (see below)
//
// Reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from the
// environment, or from .env.local or .env. REDIS_BUDGET_MB is the instance's
// size limit, 256 by default (Upstash's free tier).

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // No such file: the variables may be set in the environment instead.
  }
}

const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/+$/, "");
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN first.");
  process.exit(1);
}

const purgeAnalytics = process.argv.includes("--purge-analytics");
const budgetMb = Number(process.env.REDIS_BUDGET_MB) > 0 ? Number(process.env.REDIS_BUDGET_MB) : 256;

// First match wins. Keep in step with the table in lib/redis.ts.
const KINDS = [
  {
    name: "limiter analytics",
    match: (key) => key.startsWith("@upstash/ratelimit:events:") || key.startsWith("@upstash/analytics"),
    note: "written by older versions; never expires, safe to delete",
  },
  { name: "rate limit counters", match: (key) => key.startsWith("@upstash/ratelimit:") },
  { name: "rate limit breach counts", match: (key) => key.startsWith("breach_count:") },
  { name: "sign-ups awaiting verification", match: (key) => key.startsWith("verify_") },
  { name: "cached query results", match: (key) => key.startsWith("cache:") },
  { name: "other", match: () => true, note: "not written by this app's current code" },
];

/** At most this many keys of each kind are measured; the rest are estimated from them. */
const SAMPLE = 300;

async function pipeline(commands) {
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`Redis answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  return response.json();
}

async function command(...parts) {
  const [answer] = await pipeline([parts]);
  if (answer.error) throw new Error(answer.error);
  return answer.result;
}

const kinds = KINDS.map((kind) => ({ ...kind, keys: [], bytes: 0, measured: 0, withoutExpiry: 0 }));

let cursor = "0";
do {
  const [next, keys] = await command("SCAN", cursor, "COUNT", "500");
  cursor = String(next);
  for (const key of keys) kinds.find((kind) => kind.match(key)).keys.push(key);
} while (cursor !== "0");

let sizesKnown = true;
for (const kind of kinds) {
  const sample = kind.keys.slice(0, SAMPLE);
  for (let i = 0; i < sample.length; i += 100) {
    const batch = sample.slice(i, i + 100);
    const answers = await pipeline(batch.flatMap((key) => [["MEMORY", "USAGE", key], ["TTL", key]]));
    batch.forEach((_, index) => {
      const size = answers[index * 2];
      const ttl = answers[index * 2 + 1];
      if (size.error) sizesKnown = false;
      else if (typeof size.result === "number") kind.bytes += size.result;
      if (ttl.result === -1) kind.withoutExpiry += 1;
      kind.measured += 1;
    });
  }
  // Scale the sample up to the whole kind.
  const scale = kind.measured > 0 ? kind.keys.length / kind.measured : 0;
  kind.bytes = Math.round(kind.bytes * scale);
  kind.withoutExpiry = Math.round(kind.withoutExpiry * scale);
}

const format = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;

const totalKeys = kinds.reduce((sum, kind) => sum + kind.keys.length, 0);
const totalBytes = kinds.reduce((sum, kind) => sum + kind.bytes, 0);

console.log(`\n${"Kind".padEnd(32)}${"Keys".padStart(8)}${"Size".padStart(12)}${"No expiry".padStart(11)}`);
for (const kind of kinds) {
  if (kind.keys.length === 0) continue;
  console.log(
    `${kind.name.padEnd(32)}${String(kind.keys.length).padStart(8)}${(sizesKnown ? format(kind.bytes) : "?").padStart(12)}${String(kind.withoutExpiry).padStart(11)}` +
      (kind.note ? `   (${kind.note})` : "")
  );
}
console.log(
  `${"Total".padEnd(32)}${String(totalKeys).padStart(8)}${(sizesKnown ? format(totalBytes) : "?").padStart(12)}`
);
if (sizesKnown) {
  const share = (totalBytes / (budgetMb * 1024 * 1024)) * 100;
  console.log(`\nThat is ${share.toFixed(1)}% of ${budgetMb} MB.`);
} else {
  console.log("\nThis Redis doesn't answer MEMORY USAGE, so sizes are unknown; its console shows the total.");
}

const analytics = kinds[0];
if (analytics.keys.length > 0 && !purgeAnalytics) {
  console.log(
    `\n${analytics.keys.length} analytics keys are left over from when the limiter's analytics were on.` +
      `\nNothing reads them and they never expire. Delete them with: pnpm redis:usage --purge-analytics`
  );
}
if (purgeAnalytics) {
  let deleted = 0;
  for (let i = 0; i < analytics.keys.length; i += 100) {
    deleted += await command("DEL", ...analytics.keys.slice(i, i + 100));
  }
  console.log(`\nDeleted ${deleted} analytics keys${sizesKnown ? `, freeing about ${format(analytics.bytes)}` : ""}.`);
}
