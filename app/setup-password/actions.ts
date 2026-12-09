"use server";

import bcrypt from "bcryptjs";
import { getMongoClient } from "@/lib/mongodb";
import { claimPendingGoogleSignup } from "@/lib/pending-google-signup";
import { redirect } from "next/navigation";

export async function completeGoogleSignup(token: string, formData: FormData) {
  const trimmedToken = typeof token === "string" ? token.trim() : "";
  if (!trimmedToken) {
    redirect("/login?error=InvalidToken");
  }

  // Validate before claiming the token, so a typo doesn't burn it.
  const password = formData.get("password");
  if (typeof password !== "string" || password.length < 8) {
    redirect(`/setup-password?${new URLSearchParams({ token: trimmedToken, error: "PasswordTooShort" })}`);
  }

  // 1. Claim the pending Google data. Claiming deletes it, so a double-submit
  // can't create two accounts.
  const pending = await claimPendingGoogleSignup(trimmedToken);
  if (!pending) {
    redirect("/login?error=TokenExpired");
  }

  const db = (await getMongoClient()).db();

  // 2. Someone may have registered this email while the token was pending.
  const existingUser = await db.collection("users").findOne({ email: pending.email }, { projection: { _id: 1 } });
  if (existingUser) {
    redirect("/login?error=OAuthAccountNotLinked");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // 3. Create the user and link the Google account. If linking fails, remove
  // the user again so no half-created account is left behind.
  let insertedId;
  try {
    ({ insertedId } = await db.collection("users").insertOne({
      name: pending.name,
      email: pending.email,
      image: pending.image,
      hashedPassword,
      emailVerified: new Date(), // They proved email ownership via Google
      createdAt: new Date(),
    }));
  } catch (error) {
    // The unique index on users.email caught a registration that landed
    // between the check above and this insert.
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
    console.error({ severity: "ERROR", event: "GOOGLE_SIGNUP_LINK_FAILED", email: pending.email, error });
    redirect("/login?error=SignupUnavailable");
  }

  redirect("/login?success=AccountCreated");
}
