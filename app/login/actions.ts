"use server"

import { RATE_LIMITED_CODE, signIn, signOut } from "@/auth"
import { AuthError, CredentialsSignin } from "next-auth"
import { redirect } from "next/navigation"
import { isIiitlEmail, normalizeEmail } from "@/lib/auth-utils"

export async function signInWithCredentials(formData: FormData) {
    const email = normalizeEmail(formData.get("email"));
    const password = formData.get("password");

    if (!isIiitlEmail(email) || typeof password !== "string" || !password) {
        redirect("/login?error=InvalidCredentials")
    }

    try {
        await signIn("credentials", { email, password, redirectTo: "/" })
    } catch (error) {
        if (error instanceof CredentialsSignin && error.code === RATE_LIMITED_CODE) {
            redirect("/login?error=RateLimited")
        }
        if (error instanceof AuthError) {
            redirect("/login?error=InvalidCredentials")
        }
        throw error
    }
}

export async function signInWithGoogle() {
  try {
      await signIn("google", { redirectTo: "/" })
  } catch (error) {
      if (error instanceof AuthError) {
          redirect("/login?error=AccessDenied")
      }
      throw error
  }
}

export async function signOutUser() {
  await signOut({ redirectTo: "/" })
}
