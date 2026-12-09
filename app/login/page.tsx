import Link from "next/link";
import { signInWithCredentials, signInWithMagicLink, signInWithGoogle } from "./actions";

export const metadata = { title: "Sign in" };

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "Please sign in with an @iiitl.ac.in Google account.",
  InvalidCredentials: "That email and password did not match.",
  Configuration: "That email and password did not match.",
  RateLimited: "Too many magic-link requests. Wait a little while and try again.",
  OAuthAccountNotLinked: "That email is already registered with another sign-in method.",
  Verification: "That sign-in link has expired or already been used. Request a new one.",
};

const SUCCESS_MESSAGES: Record<string, string> = {
  PasswordSet: "Password saved. Sign in with your email and new password.",
};

const GENERIC_ERROR = "Could not sign you in. Please try again.";

export default async function LoginPage(props: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await props.searchParams;
  const errorMessage = error ? ERROR_MESSAGES[error] ?? GENERIC_ERROR : null;
  const successMessage = !errorMessage && success ? SUCCESS_MESSAGES[success] : null;

  return (
    <div className="flex min-h-[calc(100dvh-64px)] w-full flex-col bg-[#f6f4ee] lg:min-h-[1024px] lg:flex-row">
      <aside className="flex w-full flex-col justify-between border-b border-[#dfdad0] bg-[#edeae1] p-8 sm:p-12 lg:w-[42%] lg:min-w-[460px] lg:border-r lg:border-b-0 lg:py-[56px] lg:pr-[57px] lg:pl-[56px]">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-[12px]">
            <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[2px] border border-[#dfdad0] bg-[#f6f4ee] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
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
              <span className="block font-serif text-[20px] leading-[20px] font-semibold tracking-[-0.5px] text-[#161719]">
                IIITL Alumni
              </span>
              <span className="block font-mono text-[10px] leading-[15px] tracking-[0.5px] text-[#6b6862] uppercase">
                EST. 2015 · LUCKNOW
              </span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-[6px] rounded-[4px] border border-[#dfdad0] bg-[#f6f4ee]/60 px-[11px] py-[5px] font-mono text-[12px] leading-[16px] text-[#6b6862] transition-colors hover:bg-[#f6f4ee] hover:text-[#161719]"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="my-12 flex flex-col gap-[23.3px] lg:my-0">
          <div className="flex flex-col gap-[12px]">
            <div className="flex items-center gap-[8px]">
              <span className="size-[6px] rounded-full bg-[#a33b2a]" aria-hidden="true" />
              <span className="font-mono text-[11px] leading-[16.5px] font-medium tracking-[1.1px] text-[#a33b2a] uppercase">
                COMMUNITY NETWORK
              </span>
            </div>

            <blockquote className="font-serif text-[30px] leading-[36px] text-[#161719] italic">
              “A lifelong network of IIIT Lucknow builders, scholars, and leaders.”
            </blockquote>
          </div>

          <div className="relative w-full overflow-hidden rounded-[4px] border border-[#dfdad0] bg-transparent px-px pt-[1.7px] pb-px shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
            <div className="h-[256px] w-full bg-[#fafafa] mix-blend-multiply" />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-[rgba(0,0,0,0.75)] via-[rgba(0,0,0,0.4)] via-50% to-transparent p-[14px]">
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

          <p className="text-[12px] leading-[19.5px] text-[#6b6862]">
            Maintained independently by <span className="font-medium text-[#161719]">Axios</span>,
            the student technical society of IIIT Lucknow. Free, non-commercial, and
            steward-governed.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-y-[8px] border-t border-[#dfdad0] pt-[25px]">
          <span className="font-mono text-[11px] leading-[16.5px] tracking-[0.275px] text-[#6b6862] uppercase">
            420+ ALUMNI · 18 CITIES
          </span>
          <div className="flex items-center gap-[6px]">
            <span className="size-[6px] rounded-full bg-[#059669]" aria-hidden="true" />
            <span className="font-mono text-[11px] leading-[16.5px] font-medium text-[#161719] uppercase">
              COMMUNITY-RUN BY AXIOS
            </span>
          </div>
        </div>
      </aside>

      <section className="flex flex-1 items-center justify-center bg-[#f6f4ee] px-6 py-12 sm:p-[64px]">
        <div className="flex w-full max-w-[420px] flex-col gap-[28px]">
          <div className="flex flex-col gap-[8px] pt-[2px]">
            <div className="flex items-center gap-[8px]">
              <span className="inline-flex items-center rounded-[4px] border border-[#dfdad0] bg-[#edeae1] px-[11px] py-[3px] font-mono text-[11px] leading-[16.5px] font-semibold tracking-[1.1px] text-[#244b5a] uppercase">
                MEMBER ACCESS
              </span>
              <span className="font-mono text-[10px] leading-[15px] text-[#6b6862]">
                Folio 07/A
              </span>
            </div>

            <h1 className="font-serif text-[36px] leading-[40px] font-semibold tracking-[-0.9px] text-[#161719]">
              Welcome back
            </h1>

            <p className="text-[14px] leading-[22.75px] text-[#6b6862]">
              Sign in to access the alumni directory, events, and the job board.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[4px] border border-[#a33b2a]/30 bg-[#a33b2a]/10 p-[12px] text-[13px] leading-[19.5px] text-[#a33b2a]"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-[4px] border border-[#059669]/30 bg-[#059669]/10 p-[12px] text-[13px] leading-[19.5px] text-[#059669]"
            >
              {successMessage}
            </div>
          )}

          <form action={signInWithCredentials} className="flex w-full flex-col gap-[28px]">
            <div className="flex flex-col gap-[16px]">
              <div className="flex flex-col gap-[6px]">
                <label
                  htmlFor="email"
                  className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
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
                  placeholder="e.g. yourname@alumni.iiitl.ac.in"
                  className="w-full rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[12px] text-[14px] leading-[normal] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
                  >
                    PASSWORD
                  </label>
                  <Link
                    href="/contact"
                    className="text-[12px] leading-[16px] text-[#6b6862] underline decoration-[#6b6862]/60 underline-offset-2 transition-colors hover:text-[#161719]"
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
                  className="w-full rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[12px] text-[14px] leading-[normal] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-[10px] pt-[8px]">
                <button
                  type="submit"
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[4px] bg-[#244b5a] px-[16px] py-[10px] text-[14px] leading-[20px] font-medium text-[#f6f4ee] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#1e404e]"
                >
                  <span>Sign in</span>
                  <span className="text-[12px] leading-[16px]" aria-hidden="true">
                    →
                  </span>
                </button>

                <button
                  formAction={signInWithMagicLink}
                  type="submit"
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-[4px] border border-[#244b5a] bg-transparent px-[17px] py-[11px] text-[14px] leading-[20px] font-medium text-[#244b5a] transition-colors hover:bg-[#edeae1]"
                >
                  Send magic link instead
                </button>
              </div>
            </div>

            <div className="flex items-center" aria-hidden="true">
              <div className="h-px flex-1 border-t border-[#dfdad0]" />
              <span className="bg-[#f6f4ee] px-[12px] font-mono text-[12px] leading-[16px] tracking-[0.6px] text-[#6b6862] uppercase">
                OR
              </span>
            </div>

            <button
              formAction={signInWithGoogle}
              type="submit"
              formNoValidate
              className="inline-flex w-full cursor-pointer items-center justify-center gap-[12px] rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[17px] py-[11px] text-[14px] leading-[20px] font-medium text-[#161719] transition-colors hover:bg-[#edeae1]"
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

          <p className="border-t border-[#dfdad0] pt-[17px] text-center text-[12px] leading-[16px] text-[#6b6862]">
            New to IIITL Alumni?{" "}
            <Link
              href="/register"
              className="font-medium text-[#a33b2a] underline decoration-[#a33b2a]/70 underline-offset-2 transition-colors hover:text-[#161719]"
            >
              Create an account
            </Link>
          </p>

          <div className="flex items-start gap-[8px] rounded-[4px] border border-[#dfdad0] bg-[#edeae1]/70 p-[13px]">
            <img
              src="/figma/login/7f123.svg"
              alt=""
              width={14}
              height={14}
              className="mt-[2px] size-[14px] shrink-0"
              aria-hidden="true"
            />
            <p className="font-mono text-[11px] leading-[16.5px] text-[#6b6862]">
              Encrypted alumni verification via IIITL Institute Roll &amp; Axios OAuth. Zero
              third-party ad tracking.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
