"use server"

import { signIn } from "@/auth"
import { AuthError } from "next-auth"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { after } from "next/server"
import bcrypt from "bcryptjs";
import { limit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email";
import { reserveEmailSend } from "@/lib/email/quota";
import { siteUrl } from "@/lib/site-url";
import { getMongoClient } from "@/lib/mongodb";
import { isIiitlEmail, normalizeEmail, passwordProblem } from "@/lib/auth-utils";
import { isBranch } from "@/lib/branches";
import { clientIpKey } from "@/lib/client-ip";
import { discardPendingRegistration, savePendingRegistration } from "@/lib/pending-registration";

export type RegistrationState = { success: boolean; message: string } | null;

/** An error whose message is safe to show to the person registering. */
class RegistrationError extends Error {}

const CHECK_EMAIL_MESSAGE = "Check your email to verify your account.";

const MAX_NAME_LENGTH = 100;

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

    // 1. Explicitly narrow formData values to strings and reject empty/files
    if (!email) throw new RegistrationError("Please enter your email.");
    if (typeof rawPassword !== "string") throw new RegistrationError("Please enter a password.");
    if (typeof rawBranch !== "string" || !rawBranch.trim()) throw new RegistrationError("Please choose your branch.");
    if (typeof rawGradYear !== "string" || !rawGradYear.trim()) throw new RegistrationError("Please enter your graduation year.");
    if (typeof rawName !== "string" || !rawName.trim()) throw new RegistrationError("Please enter your name.");

    const password = rawPassword;
    const branch = rawBranch.trim();
    const name = rawName.trim();

    if (!isIiitlEmail(email)) throw new RegistrationError("Please use your @iiitl.ac.in email address.");

    // 2. Validate name, branch, password and graduation year
    if (name.length > MAX_NAME_LENGTH || CONTROL_CHARACTERS.test(name)) {
      throw new RegistrationError(`Please enter your name in ${MAX_NAME_LENGTH} characters or fewer.`);
    }
    if (!isBranch(branch)) throw new RegistrationError("Please choose your branch.");

    const passwordError = passwordProblem(password);
    if (passwordError) throw new RegistrationError(passwordError);

    const yearParsed = /^\d{4}$/.test(rawGradYear.trim()) ? Number(rawGradYear.trim()) : NaN;
    const currentYear = new Date().getFullYear();
    // IIITL's first batch graduated around 2018; allow a few years ahead for current students.
    if (isNaN(yearParsed) || yearParsed < 2018 || yearParsed > currentYear + 8) {
      throw new RegistrationError("Please enter a valid graduation year.");
    }

    // 3. Rate limit by IP (spam bots) and by email (inbox bombing)
    const ip = clientIpKey(await headers());
    const ipLimit = await limit(`verify_ip_${ip}`, { maxRequests: 5, window: "1h" });
    if (!ipLimit.success) throw new RegistrationError("Too many registration attempts. Please try again later.");

    const emailLimit = await limit(`verify_email_${email}`, { maxRequests: 3, window: "1h" });
    if (!emailLimit.success) throw new RegistrationError("Verification emails are being sent too quickly. Please check your inbox or wait an hour.");

    // Every path from here sends one email, so the site-wide cap applies.
    if (!(await reserveEmailSend())) {
      throw new RegistrationError("We can't send verification emails right now. Please try again in an hour, or sign up with Google.");
    }

    // 4. Hash and store the pending registration before looking whether the
    // address is taken, so both cases do the same work and fail the same way
    // (when Redis is down, say). The answer must not depend on who is a member.
    const hashedPassword = await bcrypt.hash(password, 10);
    const token = await savePendingRegistration({
      email,
      name,
      branch,
      graduationYear: yearParsed,
      hashedPassword,
    });

    // 5. Existing members get a heads-up email instead of an error, so the
    // form can't be used to find out who is registered.
    const db = (await getMongoClient()).db();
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

    // 6. New address: send the link for the registration stored above.
    // The link opens a page that asks for the password chosen above. Opening
    // it is not enough to create the account: that takes the person who
    // filled in this form, so nobody can sign up in someone else's name and
    // have a stray click (or a mail scanner following links) finish it.
    const verifyUrl = new URL("/verify-email", authUrl);
    verifyUrl.searchParams.set("token", token);

    after(async () => {
      try {
        const sent = await sendEmail({
          to: email,
          subject: "Verify your IIITL Alumni Account",
          text: `Open this link and enter the password you chose to finish creating your account: ${verifyUrl}\n\nIf you didn't sign up, you can ignore this email. Nobody can finish signing up without that password.`,
          html: `<p><a href="${verifyUrl}">Verify your account</a></p><p>You'll be asked for the password you chose when signing up.</p><p>If you didn't sign up, you can ignore this email. Nobody can finish signing up without that password.</p>`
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
      await signIn("google", { redirectTo: "/" })
  } catch (error) {
      if (error instanceof AuthError) {
          redirect("/login?error=AccessDenied")
      }
      throw error
  }
}
