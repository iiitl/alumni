"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/rbac";
import User from "@/models/User";
import { BRANCHES, isBranch } from "@/lib/branches";
import {
  inferCohortRole,
  inferIdentityFromEmailOrRoll,
  parseIiitlRoll,
  resolveInitialVerificationStatus,
  type MemberRole,
} from "@/lib/iiitl-identity";
import { limit } from "@/lib/ratelimit";
import { clientIpKey } from "@/lib/client-ip";

export type OnboardingState = { success: boolean; message: string } | null;

export async function completeOnboarding(
  _prevState: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const ip = clientIpKey(await headers());
  const rl = await limit(`onboarding_${user.id}_${ip}`, { maxRequests: 15, window: "15m" });
  if (!rl.success) {
    return { success: false, message: "Too many attempts. Please wait a few minutes." };
  }

  const mode = String(formData.get("mode") ?? "roll");
  const rawRoll = String(formData.get("rollNumber") ?? "").trim();
  const rawBranch = String(formData.get("branch") ?? "").trim();
  const rawGradYear = String(formData.get("graduationYear") ?? "").trim();
  const rawDepartment = String(formData.get("department") ?? "").trim();
  const rawDesignation = String(formData.get("designation") ?? "").trim();
  const rawCompany = String(formData.get("company") ?? "").trim().slice(0, 120);
  const rawCity = String(formData.get("city") ?? "").trim().slice(0, 120);

  await connectDB();

  const update: Record<string, unknown> = {
    onboardingCompleted: true,
  };
  if (rawCompany) update.company = rawCompany;
  if (rawCity) update.city = rawCity;

  const emailInferred = inferIdentityFromEmailOrRoll({ email: user.email });
  const isOwner = user.role === "owner";

  if (emailInferred.verified) {
    // Email carries IIITL roll metadata; students still wait for admin approval.
    update.memberRole = emailInferred.memberRole;
    update.rollNumber = emailInferred.rollNumber;
    update.joiningYear = emailInferred.joiningYear;
    update.graduationYear = emailInferred.graduationYear;
    update.branch = emailInferred.branch;
    update.degree = emailInferred.degree;
    update.verificationMethod = "email_roll";
    update.verificationStatus =
      user.verificationStatus === "verified"
        ? "verified"
        : resolveInitialVerificationStatus(emailInferred.memberRole, "email_roll", isOwner);
  } else if (mode === "faculty") {
    if (!rawDepartment || rawDepartment.length > 120) {
      return { success: false, message: "Please enter your department." };
    }
    update.memberRole = "faculty" satisfies MemberRole;
    update.department = rawDepartment;
    update.designation = rawDesignation.slice(0, 120) || "Faculty";
    update.verificationStatus =
      user.verificationStatus === "verified" || isOwner ? "verified" : "unverified";
    update.verificationMethod = user.verificationStatus === "verified" ? user.verificationMethod : "none";
  } else if (rawRoll) {
    const parsed = parseIiitlRoll(rawRoll);
    if (!parsed) {
      return {
        success: false,
        message:
          "Roll number must match IIITL format (e.g. LCI2023012, LCS2020001, LIT2021010, LCB2022005).",
      };
    }
    const taken = await User.findOne({
      rollNumber: parsed.rollNumber,
      email: { $ne: user.email },
    })
      .select("_id")
      .lean();
    if (taken) {
      return {
        success: false,
        message: "That roll number is already linked to another account.",
      };
    }
    update.memberRole = parsed.inferredMemberRole;
    update.rollNumber = parsed.rollNumber;
    update.joiningYear = parsed.joiningYear;
    update.graduationYear = parsed.graduationYear;
    update.branch = parsed.branch;
    update.degree = parsed.degree;
    update.verificationMethod = "roll_number";
    update.verificationStatus =
      user.verificationStatus === "verified" || isOwner ? "verified" : "unverified";
  } else {
    if (!isBranch(rawBranch)) {
      return {
        success: false,
        message: `Please select a branch (${BRANCHES.map((b) => b.value).join(", ")}).`,
      };
    }
    const parsedYear = /^\d{4}$/.test(rawGradYear) ? Number(rawGradYear) : NaN;
    const currentYear = new Date().getFullYear();
    if (isNaN(parsedYear) || parsedYear < 2018 || parsedYear > currentYear + 8) {
      return { success: false, message: "Please enter a valid graduation year." };
    }
    update.memberRole = inferCohortRole(parsedYear);
    update.branch = rawBranch;
    update.graduationYear = parsedYear;
    update.verificationStatus =
      user.verificationStatus === "verified" || isOwner ? "verified" : "unverified";
    update.verificationMethod = user.verificationStatus === "verified" ? user.verificationMethod : "none";
  }

  await User.updateOne({ _id: user.id }, { $set: update });
  redirect("/dashboard");
}
