"use server";

import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { isSignupToken } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import {
  claimPendingRegistration,
  insertRegisteredUser,
  readPendingRegistration,
  type PendingRegistration,
} from "@/lib/pending-registration";
import { limit } from "@/lib/ratelimit";

/**
 * Finishes a registration: checks the password against the one chosen in the
 * registration form, creates the account and signs the new member in.
 */
export async function confirmRegistration(token: string, formData: FormData) {
  if (!isSignupToken(token)) {
    redirect("/login?error=InvalidToken");
  }
  function retry(error: string): never {
    redirect(`/verify-email?${new URLSearchParams({ token, error })}`);
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !password || password.length > 1024) {
    retry("WrongPassword");
  }

  const ip = clientIpKey(await headers());
  const ipLimit = await limit(`verify_confirm_ip_${ip}`, { maxRequests: 60, window: "15m" });
  if (!ipLimit.success) {
    retry("RateLimited");
  }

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
    const claimed = await claimPendingRegistration(token);
    if (claimed) {
      await insertRegisteredUser(claimed);
      created = true;
    }
  } catch (error) {
    console.error({ severity: "ERROR", event: "EMAIL_VERIFICATION_FAILED", error });
    redirect("/login?error=SignupUnavailable");
  }
  if (!created) {
    redirect("/login?error=TokenExpired");
  }

  try {
    await signIn("credentials", { email: pending.email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect("/login?success=EmailVerified");
    }
    throw error;
  }
}
