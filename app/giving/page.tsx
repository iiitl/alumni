import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/Section";
import { getGivingContent } from "@/lib/giving";
import { ACCOUNT_FIELDS, ACCOUNT_LABELS } from "@/lib/giving-input";

export const metadata: Metadata = { title: "Give Back" };

/** Shown in a fixed-width font and selected with one click, for copying. */
const COPYABLE = new Set(["accountNumber", "ifsc", "upiId"]);

/** The Give Back page. Admins edit everything on it at /admin/giving. */
export default async function GivingPage() {
  const { account, sections } = await getGivingContent();
  const details = ACCOUNT_FIELDS.filter((field) => account[field]);

  return (
    <>
      <PageHeader title="Give Back" />
      <Section className="py-12">
        <div className="mx-auto max-w-3xl space-y-10">
          {details.length > 0 ? (
            <section
              aria-labelledby="bank-details"
              className="rounded-[4px] border border-border bg-surface p-6"
            >
              <h2 id="bank-details" className="font-serif text-2xl font-medium text-foreground">
                Bank details
              </h2>
              <dl className="mt-4 divide-y divide-border">
                {details.map((field) => (
                  <div key={field} className="grid gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-sm text-muted">{ACCOUNT_LABELS[field]}</dt>
                    <dd
                      className={`break-words text-foreground sm:col-span-2 ${
                        COPYABLE.has(field) ? "font-mono select-all" : ""
                      }`}
                    >
                      {account[field]}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : (
            <p className="text-muted">
              Details for giving will be posted here soon. For questions, please{" "}
              <Link href="/contact" className="text-foreground underline hover:text-accent">
                contact us
              </Link>
              .
            </p>
          )}

          {sections.map((section, index) => (
            <section key={index} className="space-y-2">
              <h2 className="font-serif text-2xl font-medium text-foreground">{section.title}</h2>
              {section.body && (
                <p className="whitespace-pre-line leading-relaxed text-muted">{section.body}</p>
              )}
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}
