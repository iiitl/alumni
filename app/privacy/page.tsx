import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/Section";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="DATA CUSTODIANSHIP & DPDP COMPLIANCE"
        title="Privacy Policy"
        description="How the IIITL Alumni Network collects, verifies, protects, and lets you export or delete your personal information."
      />
      <Section className="py-12">
        <div className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-muted">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              1. Who Operates This Platform
            </h2>
            <p>
              The IIITL Alumni Network is a non-commercial community initiative maintained by Axios,
              the Technical Society of IIIT Lucknow. We never sell member data or share profiles with
              third-party recruiting syndicates or advertisers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              2. Information We Collect
            </h2>
            <ul className="list-disc space-y-1.5 pl-6">
              <li>
                <strong>Account &amp; Cohort Identity:</strong> Name, <code className="font-mono">@iiitl.ac.in</code>{" "}
                email, optional roll number (e.g. <code className="font-mono">LCI2023012</code>),
                joining year, branch, graduation year, role (student, alumni, or faculty), and
                optional recovery emails.
              </li>
              <li>
                <strong>Directory Listings:</strong> Opt-in alumni records collected with consent
                and approved by administrators before public listing, plus profile edits and avatars
                uploaded by members.
              </li>
              <li>
                <strong>Community Interactions:</strong> Event RSVPs, job posts, referral requests,
                mentorship requests, and private in-site message threads.
              </li>
              <li>
                <strong>Donation Reports:</strong> If you tell us about a donation on the Give Back
                page, we keep your name, email, optional phone and batch, the amount, date and
                transaction reference, and your note. Only site administrators see them, to match
                your transfer with the alumni fund&apos;s account statement, which they may share
                with the institute&apos;s accounts office for that purpose.
              </li>
              <li>
                <strong>Security &amp; Audit Logs:</strong> Rate-limit counters (Upstash Redis) and
                administrative audit logs storing IP addresses and user agents for abuse prevention.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              3. Visibility &amp; Per-Field Privacy Controls
            </h2>
            <p>
              Public visitors only see approved basic directory cards (name, batch, branch, role,
              company, city). LinkedIn URLs, roll numbers, and optional contact emails are gated to
              signed-in members and strictly follow your settings in{" "}
              <Link href="/profile/edit" className="text-accent underline">
                Profile &amp; Privacy
              </Link>
              . Mentorship requests and message threads relay notifications via email without
              exposing either party&apos;s address.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              4. Data Export &amp; Account Deletion
            </h2>
            <p>
              Signed-in members can download a complete JSON export of their stored records or
              permanently delete their account at any time from{" "}
              <Link href="/profile/edit" className="text-accent underline">
                Profile Settings
              </Link>{" "}
              or reach out via{" "}
              <Link href="/contact" className="text-accent underline">
                the contact page
              </Link>{" "}
              for assistance.
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
