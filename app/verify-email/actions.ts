"use server";

import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { isSignupToken } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import { getMongoClient } from "@/lib/mongodb";
import {
  claimPendingRegistration,
  readPendingRegistration,
  type PendingRegistration,
} from "@/lib/pending-registration";
import { limit } from "@/lib/ratelimit";

/**
 * Finishes a registration: checks the password against the one chosen in the
 * registration form, creates the account and signs the new member in.
 *
 * Asking for the password is what ties this step to the person who filled in
 * the form. The link alone proves only that someone can read the mailbox, and
 * the owner of the mailbox may not be the one who registered.
 *
 * @param token - The token from the verification link, bound by the page.
 */
export async function confirmRegistration(token: string, formData: FormData) {
  if (!isSignupToken(token)) {
    redirect("/login?error=InvalidToken");
  }
  // Back to the form with a message; the link stays usable.
  function retry(error: string): never {
    redirect(`/verify-email?${new URLSearchParams({ token, error })}`);
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !password || password.length > 1024) {
    retry("WrongPassword");
  }

  // Each attempt on a real token costs a bcrypt comparison. The per-token
  // bucket is the tight one; the per-IP one is loose because a whole campus
  // can share an address. The IP is checked first, so a blocked address
  // can't leave a key behind for every token it makes up.
  const ip = clientIpKey(await headers());
  const ipLimit = await limit(`verify_confirm_ip_${ip}`, { maxRequests: 60, window: "15m" });
  if (!ipLimit.success) {
    retry("RateLimited");
  }
  // Counted under a hash: limiter keys show up in logs, and the token is half
  // of what it takes to finish this sign-up.
  const tokenHash = createHash("sha256").update(token).digest("hex").slice(0, 32);
  const tokenLimit = await limit(`verify_confirm_${tokenHash}`, { maxRequests: 10, window: "15m" });
  if (!tokenLimit.success) {
    retry("RateLimited");
  }

  let pending: PendingRegistration | null;
  try {
    pending = await readPendingRegistration(token);
  } catch (error) {
    console.error({ severity: "ERROR", event: "EMAIL_VERIFICATION_FAILED", error });
    redirect("/login?error=SignupUnavailable");
  }
  if (!pending) {
    redirect("/login?error=TokenExpired");
  }

  if (!(await bcrypt.compare(password, pending.hashedPassword))) {
    retry("WrongPassword");
  }

  let created = false;
  try {
    // Claiming deletes the pending data, so a double-submit can't use the link twice.
    const claimed = await claimPendingRegistration(token);
    if (claimed) {
      // Create the user only if nobody registered this email in the meantime.
      const db = (await getMongoClient()).db();
      await db.collection("users").updateOne(
        { email: claimed.email },
        {
          $setOnInsert: {
            ...claimed,
            emailVerified: new Date(),
            createdAt: new Date(),
          },
        },
        { upsert: true }
      );
      created = true;
    }
  } catch (error) {
    console.error({ severity: "ERROR", event: "EMAIL_VERIFICATION_FAILED", error });
    redirect("/login?error=SignupUnavailable");
  }
  if (!created) {
    redirect("/login?error=TokenExpired");
  }

  // They just proved they know the password, so sign them in with it. If that
  // fails (say the address got an account another way meanwhile), the login
  // page takes over.
  try {
    await signIn("credentials", { email: pending.email, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect("/login?success=EmailVerified");
    }
    throw error;
  }
}
