import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import ForgotPasswordForm from "@/app/forgot-password/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
};

export default function ForgotPasswordPage() {
  return (
    <Section className="py-20">
      <div className="mx-auto max-w-md rounded-[4px] border border-border bg-background p-8">
        <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
          ACCOUNT RECOVERY
        </span>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter your <code className="font-mono">@iiitl.ac.in</code> address or any verified
          personal recovery email linked to your profile.
        </p>

        <div className="mt-6">
          <ForgotPasswordForm />
        </div>

        <p className="mt-6 border-t border-border pt-4 text-center text-xs text-muted">
          Remembered it?{" "}
          <Link href="/login" className="font-medium text-accent underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </Section>
  );
}
