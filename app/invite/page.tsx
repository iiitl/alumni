import type { Metadata } from "next";
import Link from "next/link";
import { createHash } from "crypto";
import { connectDB } from "@/lib/db";
import { MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, isSignupToken } from "@/lib/auth-utils";
import AppToken from "@/models/AppToken";
import Alumnus from "@/models/Alumnus";
import { Section } from "@/components/Section";
import { acceptAlumnusInvite } from "@/app/invite/actions";

export const metadata: Metadata = {
  title: "Claim Your Alumni Profile",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

export default async function InvitePage(props: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await props.searchParams;

  if (!isSignupToken(token)) {
    return (
      <Section className="py-20">
        <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
          <h1 className="font-serif text-3xl font-normal">Invalid invitation link</h1>
          <p className="mt-2 text-sm text-muted">
            Please request a new invitation from an IIITL Alumni Network administrator or{" "}
            <Link href="/register" className="text-accent underline">
              register here
            </Link>
            .
          </p>
        </div>
      </Section>
    );
  }

  await connectDB();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const invite = await AppToken.findOne({
    tokenHash,
    purpose: "alumnus_invite",
    expiresAt: { $gt: new Date() },
  }).lean();

  const alumnus = invite?.alumnusId ? await Alumnus.findById(invite.alumnusId).lean() : null;

  if (
    !invite ||
    !alumnus ||
    (alumnus.verificationStatus !== "pending" && alumnus.verificationStatus !== "approved")
  ) {
    return (
      <Section className="py-20">
        <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
          <h1 className="font-serif text-3xl font-normal">Invitation unavailable</h1>
          <p className="mt-2 text-sm text-muted">
            This invitation link has expired, already been used, or its alumni record was already
            claimed.
          </p>
        </div>
      </Section>
    );
  }

  const acceptAction = acceptAlumnusInvite.bind(null, token);

  return (
    <Section className="py-20">
      <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          ALUMNI INVITATION
        </span>
        <h1 className="mt-2 font-serif text-3xl font-normal">
          Claim profile: {alumnus.name}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Set a password for <strong className="text-foreground">{invite.email}</strong> to claim
          your IIITL Alumni Network record ({alumnus.batch ? `Batch ${alumnus.batch}` : "Alumni"}).
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-[4px] border border-accent/30 bg-accent/10 p-3 text-sm text-accent">
            {error === "RateLimited"
              ? "Too many attempts. Please wait a few minutes."
              : `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_BYTES} characters.`}
          </p>
        )}

        <form action={acceptAction} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="invite-password"
              className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
            >
              CREATE PASSWORD
            </label>
            <input
              id="invite-password"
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
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-[4px] bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            Claim Profile &amp; Continue →
          </button>
        </form>
      </div>
    </Section>
  );
}
