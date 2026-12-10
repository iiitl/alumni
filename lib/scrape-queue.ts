import { getMongoClient } from "@/lib/mongodb";

/**
 * Requeues stale scraped profiles (`state: "done"` older than `olderThanDays`)
 * so the Python scraper refreshes them on its next pass.
 */
export async function requeueStaleScrapeEntries(olderThanDays: number): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  const db = (await getMongoClient()).db();
  const result = await db.collection("scrape_queue").updateMany(
    { state: "done", doneAt: { $lt: cutoff } },
    { $set: { state: "queued", attempts: 0 } }
  );
  return result.modifiedCount;
}
