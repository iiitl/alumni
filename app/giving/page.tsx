import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/Section";
import { ALUMNI_FUND_ACCOUNT } from "@/lib/alumni-fund";
import { getGivingContent } from "@/lib/giving";
import { getCurrentUser } from "@/lib/rbac";
import DonationReportForm from "@/app/giving/DonationReportForm";

export const metadata: Metadata = { title: "Give Back" };

/**
 * The Give Back page: the alumni fund's bank details, the sections admins
 * edit at /admin/giving, and a form to report a donation.
 */
export default async function GivingPage() {
  const { sections } = await getGivingContent();
  // Fills in the form for a signed-in member; the page works without it.
  const user = await getCurrentUser().catch(() => null);

  return (
    <>
      <PageHeader title="Give Back" />
      <Section className="py-12">
        <div className="mx-auto max-w-3xl space-y-10">
          <section
            aria-labelledby="bank-details"
            className="rounded-[4px] border border-border bg-surface p-6"
          >
            <h2 id="bank-details" className="font-serif text-2xl font-medium text-foreground">
              Bank details
            </h2>
            <dl className="mt-4 divide-y divide-border">
              {ALUMNI_FUND_ACCOUNT.map(({ label, value, copyable }) => (
                <div key={label} className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd
                    className={`break-words text-foreground sm:col-span-2 ${
                      copyable ? "font-mono select-all" : ""
                    }`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted">
              After sending,{" "}
              <a href="#report" className="text-foreground underline hover:text-accent">
                tell us about your donation
              </a>{" "}
              so we can confirm it and thank you.
            </p>
          </section>

          {sections.map((section, index) => (
            <section key={index} className="space-y-2">
              <h2 className="font-serif text-2xl font-medium text-foreground">{section.title}</h2>
              {section.body && (
                <p className="whitespace-pre-line leading-relaxed text-muted">{section.body}</p>
              )}
            </section>
          ))}

          <section
            id="report"
            aria-labelledby="report-heading"
            className="scroll-mt-24 rounded-[4px] border border-border bg-surface p-6"
          >
            <h2 id="report-heading" className="font-serif text-2xl font-medium text-foreground">
              Already sent a donation?
            </h2>
            <p className="mt-2 mb-6 text-sm text-muted">
              Tell us about it here. We&apos;ll look for it in the account and email you once it
              has arrived.
            </p>
            <DonationReportForm defaultName={user?.name ?? ""} defaultEmail={user?.email ?? ""} />
          </section>
        </div>
      </Section>
    </>
  );
}
