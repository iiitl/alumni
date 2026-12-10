import { limit } from "@/lib/ratelimit";

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * The most emails the site sends in an hour and in a day, to everyone
 * together. The limits per address and per IP stop one sender; these stop
 * many of them together from using the site to flood IIITL inboxes and from
 * using up the mail provider's allowance.
 */
const MAX_PER_HOUR = positiveInteger(process.env.EMAIL_MAX_PER_HOUR, 200);
const MAX_PER_DAY = positiveInteger(process.env.EMAIL_MAX_PER_DAY, 1000);

let lastLogged = 0;

function logReached(window: "hour" | "day") {
  if (Date.now() - lastLogged < 60_000) return;
  lastLogged = Date.now();
  console.error({
    severity: "ERROR",
    event: "EMAIL_CAP_REACHED",
    message: `The site reached its email limit for this ${window}. No email is sent until it resets.`,
  });
}

/**
 * Asks for room to send one email. Call it before doing work that ends in an
 * email triggered by a visitor, and send nothing when it answers false.
 */
export async function reserveEmailSend(): Promise<boolean> {
  // One after the other, so an hour that is full doesn't use up the day.
  const hour = await limit("email_all_hour", { maxRequests: MAX_PER_HOUR, window: "1 h" });
  if (!hour.success) {
    logReached("hour");
    return false;
  }
  const day = await limit("email_all_day", { maxRequests: MAX_PER_DAY, window: "1 d" });
  if (!day.success) {
    logReached("day");
    return false;
  }
  return true;
}
