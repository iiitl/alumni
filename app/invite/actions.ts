"use server";

import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isSignupToken, passwordProblem } from "@/lib/auth-utils";
import { isOwnerEmail } from "@/lib/roles";
import { clientIpKey } from "@/lib/client-ip";
import { limit } from "@/lib/ratelimit";
import AppToken from "@/models/AppToken";
import Alumnus from "@/models/Alumnus";
import User from "@/models/User";

export async function acceptAlumnusInvite(token: string, formData: FormData) {
  if (!isSignupToken(token)) {
    redirect("/login?error=InvalidToken");
  }

  const ip = clientIpKey(await headers());
  const rl = await limit(`invite_accept_${ip}`, { maxRequests: 20, window: "15m" });
  if (!rl.success) {
    redirect(`/invite?${new URLSearchParams({ token, error: "RateLimited" })}`);
  }

  const password = formData.get("password");
  if (typeof password !== "string" || passwordProblem(password)) {
    redirect(`/invite?${new URLSearchParams({ token, error: "InvalidPassword" })}`);
  }

  await connectDB();
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const claimedToken = await AppToken.findOneAndDelete({
    tokenHash,
    purpose: "alumnus_invite",
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!claimedToken || !claimedToken.alumnusId) {
    redirect("/login?error=TokenExpired");
  }

  // Refuse cleanly before touching the Alumnus listing if an account already owns this email.
  const existingUser = await User.findOne({ email: claimedToken.email }).select("_id").lean();
  if (existingUser) {
    redirect("/login?error=AccountAlreadyExists");
  }

  // Atomically claim the Alumnus record only if it is still pending or approved.
  const previousAlumnus = await Alumnus.findOneAndUpdate(
    {
      _id: claimedToken.alumnusId,
      verificationStatus: { $in: ["pending", "approved"] },
    },
    { $set: { verificationStatus: "claimed" } },
    { new: false }
  ).lean();

  if (!previousAlumnus) {
    redirect("/login?error=InvalidToken");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const now = new Date();

  try {
    await User.create({
      email: claimedToken.email,
      name: previousAlumnus.name,
      hashedPassword,
      role: isOwnerEmail(claimedToken.email) ? "owner" : "user",
      memberRole: "alumni",
      branch: previousAlumnus.branch ?? undefined,
      degree: previousAlumnus.degree ?? undefined,
      graduationYear: previousAlumnus.batch ?? undefined,
      company: previousAlumnus.company ?? undefined,
      city: previousAlumnus.city ?? undefined,
      headline: previousAlumnus.headline ?? undefined,
      linkedinUrl: previousAlumnus.linkedinUrl ?? undefined,
      image: previousAlumnus.photoUrl ?? undefined,
      skills: previousAlumnus.skills ?? [],
      alumnusId: previousAlumnus._id,
      verificationStatus: "verified",
      verificationMethod: "admin_manual",
      onboardingCompleted: true,
      emailVerified: now,
    });
  } catch (error) {
    // Roll back the Alumnus claim if a concurrent account creation collided on email.
    await Alumnus.updateOne(
      { _id: previousAlumnus._id, verificationStatus: "claimed" },
      { $set: { verificationStatus: previousAlumnus.verificationStatus } }
    );
    if ((error as { code?: unknown }).code === 11000) {
      redirect("/login?error=AccountAlreadyExists");
    }
    throw error;
  }

  redirect("/login?success=InviteClaimed");
}
