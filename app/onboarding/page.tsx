import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/rbac";
import { Section } from "@/components/Section";
import OnboardingForm from "@/app/onboarding/OnboardingForm";

export const metadata: Metadata = {
  title: "Verify & Complete Profile",
};

export const dynamic = "force-dynamic";

export default async function OnboardingPage(props: {
  searchParams: Promise<{ verify?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { verify } = await props.searchParams;
  if (user.onboardingCompleted && user.verificationStatus === "verified" && verify !== "1") {
    redirect("/dashboard");
  }

  return (
    <Section className="py-16">
      <div className="mx-auto max-w-xl rounded-[4px] border border-border bg-background p-8">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="font-mono text-[11px] font-semibold tracking-[1.1px] text-accent uppercase">
            MEMBER VERIFICATION
          </span>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground">
          Confirm your IIITL role &amp; cohort
        </h1>
        <p className="mt-2 text-sm text-muted">
          Signed in as <strong className="text-foreground">{user.email}</strong>. Verify your
          student or alumni status via your email or roll number, or register as faculty.
        </p>

        <div className="mt-6">
          <OnboardingForm
            email={user.email}
            initialBranch={user.branch}
            initialGradYear={user.graduationYear}
            initialRollNumber={user.rollNumber}
          />
        </div>
      </div>
    </Section>
  );
}
