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

  const alumnus = await Alumnus.findById(claimedToken.alumnusId).lean();
  if (!alumnus) {
    redirect("/login?error=InvalidToken");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const now = new Date();

  await User.findOneAndUpdate(
    { email: claimedToken.email },
    {
      $set: {
        name: alumnus.name,
        hashedPassword,
        memberRole: "alumni",
        branch: alumnus.branch ?? undefined,
        degree: alumnus.degree ?? undefined,
        graduationYear: alumnus.batch ?? undefined,
        company: alumnus.company ?? undefined,
        city: alumnus.city ?? undefined,
        headline: alumnus.headline ?? undefined,
        linkedinUrl: alumnus.linkedinUrl ?? undefined,
        image: alumnus.photoUrl ?? undefined,
        skills: alumnus.skills ?? [],
        alumnusId: alumnus._id,
        verificationStatus: "verified",
        verificationMethod: "admin_manual",
        onboardingCompleted: true,
        emailVerified: now,
      },
      $setOnInsert: {
        email: claimedToken.email,
        role: "user",
      },
    },
    { upsert: true }
  );

  await Alumnus.updateOne(
    { _id: alumnus._id },
    { $set: { verificationStatus: "claimed" } }
  );

  redirect("/login?success=InviteClaimed");
}
