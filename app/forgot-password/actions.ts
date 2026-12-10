"use server";

import { createHash, randomUUID } from "crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { normalizeEmail } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import { limit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email";
import User from "@/models/User";
import AppToken from "@/models/AppToken";

export type ForgotPasswordState = { success: boolean; message: string } | null;

const GENERIC_SENT_MESSAGE =
  "If an account matches that address, a password reset link has been sent.";

export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const email = normalizeEmail(formData.get("email"));
  if (!email || !email.includes("@")) {
    return { success: false, message: "Please enter a valid email address." };
  }

  const ip = clientIpKey(await headers());
  const ipLimit = await limit(`pw_reset_ip_${ip}`, { maxRequests: 10, window: "15m" });
  if (!ipLimit.success) {
    return { success: false, message: "Too many attempts. Please wait a few minutes." };
  }

  const emailLimit = await limit(`pw_reset_email_${email}`, { maxRequests: 3, window: "1h" });
  if (!emailLimit.success) {
    return { success: true, message: GENERIC_SENT_MESSAGE };
  }

  const authUrl = process.env.AUTH_URL;
  if (!authUrl) {
    return { success: false, message: "Server configuration error: AUTH_URL is missing." };
  }

  await connectDB();
  const user = await User.findOne({
    $or: [{ email }, { additionalEmails: { $elemMatch: { email, verified: true } } }],
  })
    .select("_id email")
    .lean();

  if (user) {
    const rawToken = randomUUID();
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    await AppToken.create({
      tokenHash,
      purpose: "password_reset",
      userId: user._id,
      email,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const resetUrl = new URL("/reset-password", authUrl);
    resetUrl.searchParams.set("token", rawToken);

    after(async () => {
      await sendEmail({
        to: email,
        subject: "Reset your IIITL Alumni password",
        text: `Open this link within 1 hour to set a new password: ${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `<p>Open this link within 1 hour to set a new password:</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
      });
    });
  }

  return { success: true, message: GENERIC_SENT_MESSAGE };
}
