import Image from "next/image";
import Link from "next/link";
import { signInWithCredentials, signInWithGoogle } from "./actions";

export const metadata = { title: "Sign in" };

const ERROR_MESSAGES: Record<string, string> = {
  InvalidCredentials: "That email and password don't match. Please try again.",
  CredentialsSignin: "That email and password don't match. Please try again.",
  AccessDenied: "Sign-in is limited to registered members with an @iiitl.ac.in email.",
  RateLimited: "Too many sign-in attempts. Please wait a few minutes and try again.",
  OAuthAccountNotLinked:
    "This email is registered with a password. Sign in with your password instead.",
  SignupUnavailable: "Sign-up is temporarily unavailable. Please try again later.",
  TokenExpired: "That link has expired. Please start again.",
  InvalidToken: "That link is invalid. Please start again.",
  AccountAlreadyExists:
    "An account with that email already exists. Sign in and claim your profile at /claim.",
};

const SUCCESS_MESSAGES: Record<string, string> = {
  EmailVerified: "Your email is verified. You can sign in now.",
  AccountCreated: "Your account is ready. Sign in to continue.",
  PasswordReset: "Your password has been updated. Sign in with your new password.",
  InviteClaimed: "Your alumni profile is ready. Sign in to view your dashboard.",
};

const GENERIC_ERROR = "Something went wrong while signing you in. Please try again.";

/**
 * Looks a query-string code up in a message table. Own keys only, so a code
 * like `__proto__` or `constructor` can't pull something other than a message
 * out of the object and break the page.
 */
function messageFor(messages: Record<string, string>, code: unknown): string | null {
  return typeof code === "string" && Object.hasOwn(messages, code) ? messages[code] : null;
}

export default async function LoginPage(props: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await props.searchParams;
  const errorMessage = error ? messageFor(ERROR_MESSAGES, error) ?? GENERIC_ERROR : null;
  const successMessage = !errorMessage && success ? messageFor(SUCCESS_MESSAGES, success) : null;

  return (
    <div className="flex min-h-[calc(100dvh-64px)] w-full flex-col bg-background lg:min-h-[1024px] lg:flex-row">
      <aside className="flex w-full flex-col justify-between border-b border-border bg-surface p-8 sm:p-12 lg:w-[42%] lg:min-w-[460px] lg:border-r lg:border-b-0 lg:py-[56px] lg:pr-[57px] lg:pl-[56px]">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-[12px]">
            <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[2px] border border-border bg-background drop-shadow-button">
              <img
                src="/figma/login/72063.svg"
                alt=""
                width={22}
                height={22}
                className="size-[22px]"
                aria-hidden="true"
              />
            </span>
            <span className="flex flex-col gap-[4px]">
              <span className="block font-serif text-[20px] leading-[20px] font-semibold tracking-[-0.5px] text-foreground">
                IIITL Alumni
              </span>
              <span className="block font-mono text-[10px] leading-[15px] tracking-[0.5px] text-muted uppercase">
                EST. 2015 · LUCKNOW
              </span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-[6px] rounded-[4px] border border-border bg-background/60 px-[11px] py-[5px] font-mono text-[12px] leading-[16px] text-muted transition-colors hover:bg-background hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="my-12 flex flex-col gap-[23.3px] lg:my-0">
          <div className="flex flex-col gap-[12px]">
            <div className="flex items-center gap-[8px]">
              <span className="size-[6px] rounded-full bg-accent" aria-hidden="true" />
              <span className="font-mono text-[11px] leading-[16.5px] font-medium tracking-[1.1px] text-accent uppercase">
                COMMUNITY NETWORK
              </span>
            </div>

            <blockquote className="font-serif text-[30px] leading-[36px] text-foreground italic">
              “A lifelong network of IIIT Lucknow builders, scholars, and leaders.”
            </blockquote>
          </div>

          <div className="relative h-[256px] w-full overflow-hidden rounded-[4px] border border-border shadow-button">
            <Image
              src="/figma/about/campus-banner.png"
              alt="IIIT Lucknow's permanent campus at Chak Ganjaria"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/40 via-50% to-transparent p-[14px]">
              <div className="flex items-center gap-[6px]">
                <img
                  src="/figma/login/9c622.svg"
                  alt=""
                  width={12}
                  height={12}
                  className="size-[12px] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] leading-[15px] text-white">
                  Permanent Campus · Chak Ganjaria, Lucknow
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] leading-[15px] text-white/80">
                Plate No. 01
              </span>
            </div>
          </div>

          <p className="text-[12px] leading-[19.5px] text-muted">
            Maintained independently by <span className="font-medium text-foreground">Axios</span>,
            the student technical society of IIIT Lucknow. Free, non-commercial, and
            steward-governed.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-y-[8px] border-t border-border pt-[25px]">
          <span className="font-mono text-[11px] leading-[16.5px] tracking-[0.275px] text-muted uppercase">
            DIRECTORY · EVENTS · JOBS
          </span>
          <div className="flex items-center gap-[6px]">
            <span className="size-[6px] rounded-full bg-status-active" aria-hidden="true" />
            <span className="font-mono text-[11px] leading-[16.5px] font-medium text-foreground uppercase">
              COMMUNITY-RUN BY AXIOS
            </span>
          </div>
        </div>
      </aside>

      <section className="flex flex-1 items-center justify-center bg-background px-6 py-12 sm:p-[64px]">
        <div className="flex w-full max-w-[420px] flex-col gap-[28px]">
          <div className="flex flex-col gap-[8px] pt-[2px]">
            <div className="flex items-center gap-[8px]">
              <span className="inline-flex items-center rounded-[4px] border border-border bg-surface px-[11px] py-[3px] font-mono text-[11px] leading-[16.5px] font-semibold tracking-[1.1px] text-brand uppercase">
                MEMBER ACCESS
              </span>
              <span className="font-mono text-[10px] leading-[15px] text-muted">
                Folio 07/A
              </span>
            </div>

            <h1 className="font-serif text-[36px] leading-[40px] font-semibold tracking-[-0.9px] text-foreground">
              Welcome back
            </h1>

            <p className="text-[14px] leading-[22.75px] text-muted">
              Sign in to access the alumni directory, events, and the job board.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[4px] border border-accent/30 bg-accent/10 p-[12px] text-[13px] leading-[19.5px] text-accent"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-[4px] border border-status-active/30 bg-status-active/10 p-[12px] text-[13px] leading-[19.5px] text-status-active"
            >
              {successMessage}
            </div>
          )}

          <form action={signInWithCredentials} className="flex w-full flex-col gap-[28px]">
            <div className="flex flex-col gap-[16px]">
              <div className="flex flex-col gap-[6px]">
                <label
                  htmlFor="email"
                  className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
                >
                  EMAIL ADDRESS
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="e.g. rollno@iiitl.ac.in"
                  className="w-full rounded-[4px] border border-border bg-background px-[15px] py-[12px] text-[14px] leading-[normal] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
                  >
                    PASSWORD
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[12px] leading-[16px] text-muted underline decoration-muted/60 underline-offset-2 transition-colors hover:text-foreground"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="password"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className="w-full rounded-[4px] border border-border bg-background px-[15px] py-[12px] text-[14px] leading-[normal] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-[10px] pt-[8px]">
                <button
                  type="submit"
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[4px] bg-brand px-[16px] py-[10px] text-[14px] leading-[20px] font-medium text-background drop-shadow-button transition-colors hover:bg-brand-700"
                >
                  <span>Sign in</span>
                  <span className="text-[12px] leading-[16px]" aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center" aria-hidden="true">
              <div className="h-px flex-1 border-t border-border" />
              <span className="bg-background px-[12px] font-mono text-[12px] leading-[16px] tracking-[0.6px] text-muted uppercase">
                OR
              </span>
            </div>

            <button
              formAction={signInWithGoogle}
              type="submit"
              formNoValidate
              className="inline-flex w-full cursor-pointer items-center justify-center gap-[12px] rounded-[4px] border border-border bg-background px-[17px] py-[11px] text-[14px] leading-[20px] font-medium text-foreground transition-colors hover:bg-surface"
            >
              <img
                src="/figma/login/358b0.svg"
                alt=""
                width={18}
                height={18}
                className="size-[18px] shrink-0"
                aria-hidden="true"
              />
              <span>Sign in with Google</span>
            </button>
          </form>

          <p className="border-t border-border pt-[17px] text-center text-[12px] leading-[16px] text-muted">
            New to IIITL Alumni?{" "}
            <Link
              href="/register"
              className="font-medium text-accent underline decoration-accent/70 underline-offset-2 transition-colors hover:text-foreground"
            >
              Create an account
            </Link>
          </p>

          <div className="flex items-start gap-[8px] rounded-[4px] border border-border bg-surface/70 p-[13px]">
            <img
              src="/figma/login/7f123.svg"
              alt=""
              width={14}
              height={14}
              className="mt-[2px] size-[14px] shrink-0"
              aria-hidden="true"
            />
            <p className="font-mono text-[11px] leading-[16.5px] text-muted">
              Encrypted alumni verification via IIITL Institute Roll &amp; Axios OAuth. Zero
              third-party ad tracking.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
