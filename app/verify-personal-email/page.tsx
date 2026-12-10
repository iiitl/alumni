import { createHash } from "crypto";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { isSignupToken } from "@/lib/auth-utils";
import AppToken from "@/models/AppToken";
import User from "@/models/User";
import { Section } from "@/components/Section";

export const metadata = {
  title: "Verify Personal Email",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

export const dynamic = "force-dynamic";

export default async function VerifyPersonalEmailPage(props: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await props.searchParams;

  let verifiedEmail: string | null = null;

  if (isSignupToken(token)) {
    await connectDB();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const claimed = await AppToken.findOneAndDelete({
      tokenHash,
      purpose: "personal_email",
      expiresAt: { $gt: new Date() },
    }).lean();

    if (claimed && claimed.userId) {
      await User.updateOne(
        { _id: claimed.userId, "additionalEmails.email": claimed.email },
        { $set: { "additionalEmails.$.verified": true } }
      );
      verifiedEmail = claimed.email;
    }
  }

  return (
    <Section className="py-20">
      <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
        <h1 className="font-serif text-3xl font-normal">
          {verifiedEmail ? "Personal email verified" : "Link invalid or expired"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {verifiedEmail
            ? `${verifiedEmail} is now verified and can be used for account recovery.`
            : "Please generate a new verification link from your Profile Settings page."}
        </p>
        <div className="mt-6">
          <Link
            href="/profile/edit"
            className="inline-flex rounded-[4px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Go to Profile Settings →
          </Link>
        </div>
      </div>
    </Section>
  );
}
