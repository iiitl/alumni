import type { Metadata } from "next";
import Link from "next/link";
import { confirmRegistration } from "@/app/verify-email/actions";
import { Section } from "@/components/Section";
import { isSignupToken } from "@/lib/auth-utils";

export const metadata: Metadata = {
  title: "Verify your email",
  // The URL carries a one-time signup token: keep it out of search results and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ERROR_MESSAGES: Record<string, string> = {
  WrongPassword: "That isn't the password chosen at sign-up. Please try again.",
  RateLimited: "Too many attempts. Please wait a few minutes and try again.",
};

export default async function VerifyEmailPage(props: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await props.searchParams;

  if (!isSignupToken(token)) {
    return (
      <Section className="py-20">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-background p-8">
          <h1 className="font-serif text-3xl font-semibold">This link is not valid</h1>
          <p className="mt-2 text-sm text-muted">
            Please open the link from your verification email again, or{" "}
            <Link href="/register" className="font-medium text-brand">
              sign up again
            </Link>
            .
          </p>
        </div>
      </Section>
    );
  }

  const errorMessage =
    typeof error === "string" && Object.hasOwn(ERROR_MESSAGES, error) ? ERROR_MESSAGES[error] : null;

  // Bind the token to the server action so it can't be tampered with by the user
  const actionWithToken = confirmRegistration.bind(null, token);

  return (
    <Section className="py-20">
      <div className="mx-auto max-w-md rounded-xl border border-border bg-background p-8">
        <h1 className="font-serif text-3xl font-semibold">One last step</h1>
        <p className="mt-2 text-sm text-muted">
          Enter the password you chose when signing up. That confirms your email and signs
          you in.
        </p>

        {errorMessage && (
          <p role="alert" className="mt-4 rounded-md border border-border bg-surface p-3 text-sm">
            {errorMessage}
          </p>
        )}

        <form action={actionWithToken} className="mt-6 space-y-4">
          <div>
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              autoComplete="current-password"
              type="password"
              name="password"
              required
              className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md bg-brand text-sm font-semibold text-white hover:bg-brand-700"
          >
            Verify email &amp; sign in
          </button>
        </form>

        <p className="mt-4 text-sm text-muted">
          Didn&apos;t sign up? You can close this page: no account is created without that
          password. Forgot it?{" "}
          <Link href="/register" className="font-medium text-brand">
            Sign up again
          </Link>
          .
        </p>
      </div>
    </Section>
  );
}
