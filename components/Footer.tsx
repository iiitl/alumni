import Link from "next/link";

const cols: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "THE NETWORK",
    links: [
      { href: "/directory", label: "Directory" },
      { href: "/directory", label: "Batches" },
      { href: "/events", label: "Chapters" },
      { href: "/giving", label: "Mentorship" },
    ],
  },
  {
    title: "PROGRAMS",
    links: [
      { href: "/news", label: "Founders Club" },
      { href: "/giving", label: "Tech Grants" },
      { href: "/giving", label: "Student Fund" },
      { href: "/events", label: "Events" },
    ],
  },
  {
    title: "AXIOS & IIITL",
    links: [
      { href: "/about", label: "Axios Technical Society" },
      { href: "/events", label: "Hackathons" },
      { href: "/about", label: "Campus" },
      { href: "/news", label: "Research" },
    ],
  },
  {
    title: "LEDGER",
    links: [
      { href: "/about", label: "Constitution" },
      { href: "/about", label: "Code of Conduct" },
      { href: "/about#governance", label: "Privacy" },
      { href: "/contact", label: "Annual Report" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-[1280px] px-6 py-[64px] lg:px-[48px]">
        <div className="grid grid-cols-2 gap-[48px] border-b border-border pb-[49px] lg:grid-cols-4">
          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="mb-[15px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                {col.title}
              </h4>
              <ul className="space-y-[9px]">
                {col.links.map((l) => (
                  <li key={l.label} className="pb-[0.84px]">
                    <Link
                      href={l.href}
                      className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-start justify-between gap-6 pt-[32px] lg:flex-row lg:items-center">
          <p className="max-w-[672px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
            Made with{" "}
            <span className="font-[family-name:var(--font-symbol)] text-accent">
              ♦
            </span>{" "}
            by Axios — The Technical Society of IIIT Lucknow. Independent
            community initiative, not an official institute body.
          </p>

          <div className="flex flex-wrap items-center gap-[16px]">
            <span className="text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-muted">
              © 2026 IIITL ALUMNI
            </span>
            <span className="h-[12px] w-px bg-border" aria-hidden="true" />
            <span className="rounded-[2px] border border-border bg-background px-[9px] pt-[2px] pb-[3.19px] text-[11px] font-semibold leading-[13.2px] tracking-[1.1px] text-foreground">
              V1.4 / 2026 EDITION
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
