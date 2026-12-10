"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { getMongoClient } from "@/lib/mongodb";
import { claimPendingGoogleSignup } from "@/lib/pending-google-signup";
import { redirect } from "next/navigation";
import { MIN_PASSWORD_LENGTH, isSignupToken, passwordProblem } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import { limit } from "@/lib/ratelimit";
import {
  inferIdentityFromEmailOrRoll,
  resolveInitialVerificationStatus,
} from "@/lib/iiitl-identity";
import { isOwnerEmail } from "@/lib/rbac";

export async function completeGoogleSignup(token: string, formData: FormData) {
  const trimmedToken = typeof token === "string" ? token.trim() : "";
  if (!isSignupToken(trimmedToken)) {
    redirect("/login?error=InvalidToken");
  }

  const ip = clientIpKey(await headers());
  const { success } = await limit(`setup_password_ip_${ip}`, { maxRequests: 30, window: "15m" });
  if (!success) {
    redirect(`/setup-password?${new URLSearchParams({ token: trimmedToken, error: "RateLimited" })}`);
  }

  const password = formData.get("password");
  if (typeof password !== "string" || passwordProblem(password)) {
    const error =
      typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH
        ? "PasswordTooLong"
        : "PasswordTooShort";
    redirect(`/setup-password?${new URLSearchParams({ token: trimmedToken, error })}`);
  }

  const pending = await claimPendingGoogleSignup(trimmedToken);
  if (!pending) {
    redirect("/login?error=TokenExpired");
  }

  const db = (await getMongoClient()).db();

  const existingUser = await db
    .collection("users")
    .findOne({ email: pending.email }, { projection: { _id: 1 } });
  if (existingUser) {
    redirect("/login?error=OAuthAccountNotLinked");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const inferred = inferIdentityFromEmailOrRoll({ email: pending.email });
  const now = new Date();
  const isOwner = isOwnerEmail(pending.email);

  const userInsert: Record<string, unknown> = {
    name: pending.name,
    email: pending.email,
    image: pending.image,
    hashedPassword,
    role: isOwner ? "owner" : "user",
    verificationStatus: resolveInitialVerificationStatus(
      inferred.memberRole,
      inferred.verificationMethod,
      isOwner
    ),
    verificationMethod: inferred.verificationMethod,
    onboardingCompleted: inferred.verified,
    emailVerified: now,
    createdAt: now,
    updatedAt: now,
  };

  if (inferred.verified) {
    userInsert.memberRole = inferred.memberRole;
    userInsert.rollNumber = inferred.rollNumber;
    userInsert.joiningYear = inferred.joiningYear;
    userInsert.graduationYear = inferred.graduationYear;
    userInsert.branch = inferred.branch;
    userInsert.degree = inferred.degree;
  }

  let insertedId;
  try {
    ({ insertedId } = await db.collection("users").insertOne(userInsert));
  } catch (error) {
    if ((error as { code?: unknown }).code === 11000) {
      redirect("/login?error=OAuthAccountNotLinked");
    }
    throw error;
  }

  try {
    await db.collection("accounts").insertOne({
      userId: insertedId,
      type: "oidc",
      provider: "google",
      providerAccountId: pending.googleAccountId,
    });
  } catch (error) {
    await db.collection("users").deleteOne({ _id: insertedId });
    console.error({
      severity: "ERROR",
      event: "GOOGLE_SIGNUP_LINK_FAILED",
      email: pending.email,
      error,
    });
    redirect("/login?error=SignupUnavailable");
  }

  redirect("/login?success=AccountCreated");
}
