"use server";

import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isSignupToken, passwordProblem } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import { limit } from "@/lib/ratelimit";
import AppToken from "@/models/AppToken";
import User from "@/models/User";

export async function completePasswordReset(token: string, formData: FormData) {
  if (!isSignupToken(token)) {
    redirect("/login?error=InvalidToken");
  }

  const ip = clientIpKey(await headers());
  const rl = await limit(`pw_reset_confirm_${ip}`, { maxRequests: 20, window: "15m" });
  if (!rl.success) {
    redirect(`/reset-password?${new URLSearchParams({ token, error: "RateLimited" })}`);
  }

  const password = formData.get("password");
  if (typeof password !== "string" || passwordProblem(password)) {
    redirect(`/reset-password?${new URLSearchParams({ token, error: "InvalidPassword" })}`);
  }

  await connectDB();
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const claimed = await AppToken.findOneAndDelete({
    tokenHash,
    purpose: "password_reset",
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!claimed || !claimed.userId) {
    redirect("/login?error=TokenExpired");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.updateOne({ _id: claimed.userId }, { $set: { hashedPassword } });

  redirect("/login?success=PasswordReset");
}
