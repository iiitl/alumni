"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { after } from "next/server";
import bcrypt from "bcryptjs";
import { limit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email";
import { reserveEmailSend } from "@/lib/email/quota";
import { siteUrl } from "@/lib/site-url";
import { getMongoClient } from "@/lib/mongodb";
import { isIiitlEmail, normalizeEmail, passwordProblem } from "@/lib/auth-utils";
import { isBranch } from "@/lib/branches";
import { clientIpKey } from "@/lib/client-ip";
import {
  discardPendingRegistration,
  savePendingRegistration,
  type PendingRegistration,
} from "@/lib/pending-registration";
import {
  inferCohortRole,
  inferIdentityFromEmailOrRoll,
  parseIiitlRoll,
  resolveInitialVerificationStatus,
  type MemberRole,
} from "@/lib/iiitl-identity";
import { isOwnerEmail } from "@/lib/roles";

export type RegistrationState = { success: boolean; message: string } | null;

/** An error whose message is safe to show to the person registering. */
class RegistrationError extends Error {}

const CHECK_EMAIL_MESSAGE = "Check your email to verify your account.";

const MAX_NAME_LENGTH = 100;
const MAX_TEXT_FIELD = 120;

/** Control characters: line breaks, tabs, escapes. Never part of a name. */
const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F-\u009F]/;

export async function handleRegistration(
  prevState: RegistrationState,
  formData: FormData
): Promise<RegistrationState> {
  try {
    const authUrl = siteUrl();
    if (!authUrl) throw new Error("Server configuration error: AUTH_URL is missing.");

    const email = normalizeEmail(formData.get("email"));
    const rawPassword = formData.get("password");
    const rawBranch = formData.get("branch");
    const rawGradYear = formData.get("graduationYear");
    const rawName = formData.get("name");
    const rawRoleChoice = formData.get("memberRole");
    const rawRollNumber = formData.get("rollNumber");
    const rawDepartment = formData.get("department");
    const rawDesignation = formData.get("designation");

    if (!email) throw new RegistrationError("Please enter your email.");
    if (typeof rawPassword !== "string") throw new RegistrationError("Please enter a password.");
    if (typeof rawName !== "string" || !rawName.trim()) {
      throw new RegistrationError("Please enter your name.");
    }

    const password = rawPassword;
    const name = rawName.trim();

    if (!isIiitlEmail(email)) {
      throw new RegistrationError("Please use your @iiitl.ac.in email address.");
    }

    if (name.length > MAX_NAME_LENGTH || CONTROL_CHARACTERS.test(name)) {
      throw new RegistrationError(
        `Please enter your name in ${MAX_NAME_LENGTH} characters or fewer.`
      );
    }

    const passwordError = passwordProblem(password);
    if (passwordError) throw new RegistrationError(passwordError);

    const rollInput = typeof rawRollNumber === "string" ? rawRollNumber.trim() : "";
    if (rollInput && !parseIiitlRoll(rollInput)) {
      throw new RegistrationError(
        "Roll number must follow the IIITL format (e.g. LCI2023012, LCS2020001, LIT2021015, LCB2022010)."
      );
    }

    const inferred = inferIdentityFromEmailOrRoll({ email, rollNumber: rollInput });

    // Prevent a roll-number student email from impersonating faculty.
    const requestedRole: MemberRole =
      rawRoleChoice === "faculty" && inferred.verificationMethod !== "email_roll"
        ? "faculty"
        : rawRoleChoice === "student" || rawRoleChoice === "alumni"
          ? rawRoleChoice
          : "alumni";

    let memberRole: MemberRole = requestedRole;
    let branch: string | null = null;
    let degree: string | null = null;
    let joiningYear: number | null = null;
    let graduationYear: number | null = null;
    let rollNumber: string | null = null;
    let department: string | null = null;
    let designation: string | null = null;
    let verificationStatus: "verified" | "pending" | "unverified" = "unverified";
    let verificationMethod = inferred.verificationMethod;

    if (inferred.verified && requestedRole !== "faculty") {
      // Populate parsed roll/branch/cohort metadata; students remain unverified
      // until claimed & approved by an admin.
      memberRole = inferred.memberRole ?? requestedRole;
      branch = inferred.branch;
      degree = inferred.degree;
      joiningYear = inferred.joiningYear;
      graduationYear = inferred.graduationYear;
      rollNumber = inferred.rollNumber;
      verificationMethod = inferred.verificationMethod;
      verificationStatus = resolveInitialVerificationStatus(
        memberRole,
        verificationMethod,
        isOwnerEmail(email)
      );
    } else if (requestedRole === "faculty") {
      const dept = typeof rawDepartment === "string" ? rawDepartment.trim() : "";
      const desig = typeof rawDesignation === "string" ? rawDesignation.trim() : "";
      if (!dept || dept.length > MAX_TEXT_FIELD || CONTROL_CHARACTERS.test(dept)) {
        throw new RegistrationError("Please enter your department (e.g. Computer Science).");
      }
      if (desig.length > MAX_TEXT_FIELD || CONTROL_CHARACTERS.test(desig)) {
        throw new RegistrationError("Please enter a valid designation.");
      }
      memberRole = "faculty";
      department = dept;
      designation = desig || "Faculty";
      verificationMethod = "none";
      verificationStatus = isOwnerEmail(email) ? "verified" : "unverified";
    } else {
      if (typeof rawBranch !== "string" || !rawBranch.trim() || !isBranch(rawBranch.trim())) {
        throw new RegistrationError("Please choose your branch.");
      }
      if (typeof rawGradYear !== "string" || !rawGradYear.trim()) {
        throw new RegistrationError("Please enter your graduation year.");
      }
      const yearParsed = /^\d{4}$/.test(rawGradYear.trim()) ? Number(rawGradYear.trim()) : NaN;
      const currentYear = new Date().getFullYear();
      if (isNaN(yearParsed) || yearParsed < 2018 || yearParsed > currentYear + 8) {
        throw new RegistrationError("Please enter a valid graduation year.");
      }
      branch = rawBranch.trim();
      graduationYear = yearParsed;
      memberRole = inferCohortRole(yearParsed);
      verificationMethod = "none";
      verificationStatus = isOwnerEmail(email) ? "verified" : "unverified";
    }

    // Rate limit by IP (spam bots) and by email (inbox bombing)
    const ip = clientIpKey(await headers());
    const ipLimit = await limit(`verify_ip_${ip}`, { maxRequests: 5, window: "1h" });
    if (!ipLimit.success) {
      throw new RegistrationError("Too many registration attempts. Please try again later.");
    }

    const emailLimit = await limit(`verify_email_${email}`, { maxRequests: 3, window: "1h" });
    if (!emailLimit.success) {
      throw new RegistrationError(
        "Verification emails are being sent too quickly. Please check your inbox or wait an hour."
      );
    }

    const db = (await getMongoClient()).db();

    if (rollNumber) {
      const existingRoll = await db
        .collection("users")
        .findOne({ rollNumber, email: { $ne: email } }, { projection: { _id: 1 } });
      if (existingRoll) {
        throw new RegistrationError(
          "This roll number is already linked to another verified account."
        );
      }
    }

    // Every path from here sends one email, so the site-wide cap applies.
    if (!(await reserveEmailSend())) {
      throw new RegistrationError("We can't send verification emails right now. Please try again in an hour, or sign up with Google.");
    }

    // Hash and store the pending registration before looking whether the
    // address is taken, so both cases do the same work and fail the same way
    // (when Redis is down, say). The answer must not depend on who is a member.
    const hashedPassword = await bcrypt.hash(password, 10);
    const pendingPayload: PendingRegistration = {
      email,
      name,
      branch,
      degree,
      graduationYear,
      joiningYear,
      rollNumber,
      memberRole,
      department,
      designation,
      verificationStatus,
      verificationMethod,
      hashedPassword,
    };

    const token = await savePendingRegistration(pendingPayload);

    const existingUser = await db.collection("users").findOne({ email }, { projection: { _id: 1 } });
    if (existingUser) {
      const loginUrl = new URL("/login", authUrl);
      after(async () => {
        await discardPendingRegistration(token).catch((error) =>
          console.error({ severity: "ERROR", event: "PENDING_REGISTRATION_DISCARD_FAILED", error })
        );
        await sendEmail({
          to: email,
          subject: "You already have an IIITL Alumni account",
          text: `Someone tried to register with this email, but you already have an account. Sign in at ${loginUrl}. If this wasn't you, you can ignore this email.`,
        });
      });
      return { success: true, message: CHECK_EMAIL_MESSAGE };
    }

    const verifyUrl = new URL("/verify-email", authUrl);
    verifyUrl.searchParams.set("token", token);

    after(async () => {
      try {
        const sent = await sendEmail({
          to: email,
          subject: "Verify your IIITL Alumni Account",
          text: `Open this link and enter the password you chose to finish creating your account: ${verifyUrl}\n\nIf you didn't sign up, you can ignore this email. Nobody can finish signing up without that password.`,
          html: `<p><a href="${verifyUrl}">Verify your account</a></p><p>You'll be asked for the password you chose when signing up.</p><p>If you didn't sign up, you can ignore this email. Nobody can finish signing up without that password.</p>`,
        });

        if (!sent) throw new Error("Failed to send verification email.");
      } catch (error) {
        console.error({ severity: "ERROR", event: "REGISTRATION_EMAIL_FAILED", error });
        await discardPendingRegistration(token);
      }
    });

    return { success: true, message: CHECK_EMAIL_MESSAGE };
  } catch (error) {
    if (error instanceof RegistrationError) {
      return { success: false, message: error.message };
    }
    console.error({ severity: "ERROR", event: "REGISTRATION_FAILED", error });
    return { success: false, message: "Registration failed. Please try again later." };
  }
}

export async function signUpWithGoogle() {
  try {
    await signIn("google", { redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect("/login?error=AccessDenied");
    }
    throw error;
  }
}
