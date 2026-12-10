import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, isSignupToken } from "@/lib/auth-utils";
import { completePasswordReset } from "@/app/reset-password/actions";

export const metadata: Metadata = {
  title: "Choose New Password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ERROR_MESSAGES: Record<string, string> = {
  InvalidPassword: `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_BYTES} characters.`,
  RateLimited: "Too many attempts. Please wait a few minutes and try again.",
};

export default async function ResetPasswordPage(props: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await props.searchParams;

  if (!isSignupToken(token)) {
    return (
      <Section className="py-20">
        <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
          <h1 className="font-serif text-3xl font-normal">Invalid reset link</h1>
          <p className="mt-2 text-sm text-muted">
            Request a new link on{" "}
            <Link href="/forgot-password" className="font-medium text-accent underline">
              the password recovery page
            </Link>
            .
          </p>
        </div>
      </Section>
    );
  }

  const errorMessage =
    typeof error === "string" && Object.hasOwn(ERROR_MESSAGES, error) ? ERROR_MESSAGES[error] : null;
  const actionWithToken = completePasswordReset.bind(null, token);

  return (
    <Section className="py-20">
      <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
        <h1 className="font-serif text-3xl font-normal">Set a new password</h1>
        <p className="mt-2 text-sm text-muted">
          Choose a strong password to regain access to your account.
        </p>

        {errorMessage && (
          <p role="alert" className="mt-4 rounded-[4px] border border-accent/30 bg-accent/10 p-3 text-sm text-accent">
            {errorMessage}
          </p>
        )}

        <form action={actionWithToken} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
            >
              NEW PASSWORD
            </label>
            <input
              id="new-password"
              name="password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_BYTES}
              autoComplete="new-password"
              className="mt-1.5 w-full rounded-[4px] border border-border bg-background px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-[4px] bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            Update password →
          </button>
        </form>
      </div>
    </Section>
  );
}
