import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/Section";

export const metadata: Metadata = {
  title: "Terms of Use",
};

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="COMMUNITY CHARTER"
        title="Terms of Use"
        description="Guidelines for participating in the IIIT Lucknow Alumni Network."
      />
      <Section className="py-12">
        <div className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-muted">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              1. Membership Eligibility
            </h2>
            <p>
              Accounts are restricted to IIIT Lucknow students, alumni, and faculty verified via
              an institute <code className="font-mono">@iiitl.ac.in</code> address, institute roll
              number, or administrator-approved alumni invitation.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              2. Acceptable Use &amp; Referral Honor Code
            </h2>
            <ul className="list-disc space-y-1.5 pl-6">
              <li>Do not scrape, harvest, or redistribute member directory data.</li>
              <li>
                Do not send unsolicited bulk pitches, commercial spam, or agency recruiting posts.
              </li>
              <li>
                Respect member privacy settings and use the built-in block/report tools if any
                interaction violates community standards.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground">
              3. Moderation &amp; Governance
            </h2>
            <p>
              The platform is maintained by Axios volunteers and governed by appointed
              administrators under the site owner. Administrators may reject unverified listings,
              review safety reports, or revoke access for policy violations, with actions logged in
              the audit trail. For questions, visit{" "}
              <Link href="/contact" className="text-accent underline">
                Contact
              </Link>
              .
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
