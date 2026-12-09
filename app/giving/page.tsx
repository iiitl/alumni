import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Give Back" };

const metrics = [
  {
    label: "TARGET ENDOWMENT POOL",
    labelClass: "text-muted",
    value: "₹1,00,00,000",
    caption: "₹42.8L committed across ’15–’23 cohorts",
  },
  {
    label: "DIRECT DISBURSEMENT",
    labelClass: "text-brand",
    value: "100%",
    caption: "Every rupee goes directly to student bank accounts & stipends",
  },
  {
    label: "ADMINISTRATIVE OVERHEAD",
    labelClass: "text-muted",
    value: "0.0%",
    caption: "Operational infrastructure fully underwritten by Axios",
  },
];

const givingTracks = [
  {
    trackLabel: "TRACK 01 · NEED-BASED AID",
    dotClass: "bg-accent",
    bulletClass: "text-accent",
    title: "Tuition Relief & Device Grants",
    description:
      "Ensuring no admitted student abandons their coursework due to sudden family hardship. Funds cover semester tuition differentials and modern development hardware (laptops, testing boards).",
    bullets: [
      "₹25,000–₹1,50,000 per student grant",
      "Verified by student welfare committee",
      "18 students supported in AY 2025–26",
    ],
    ctaLabel: "Endow a Scholarship →",
    ctaHref: "/login",
    ctaClass:
      "bg-accent text-white pt-[9.5px] pb-[9.69px] px-[16px] hover:opacity-90",
  },
  {
    trackLabel: "TRACK 02 · RESEARCH & PROTOTYPES",
    dotClass: "bg-brand",
    bulletClass: "text-brand",
    title: "Capstone & Conference Travel",
    description:
      "Funding compute credits, ASIC/FPGA prototyping boards, and international travel stipends for students publishing papers at NeurIPS, ICSE, SIGCOMM, or building foundational open-source tools.",
    bullets: [
      "₹40,000–₹1,20,000 per accepted paper",
      "Fast 7-day review by alumni researchers",
      "Sponsored 6 tier-1 conference delegations",
    ],
    ctaLabel: "Fund Student Research →",
    ctaHref: "/login",
    ctaClass:
      "bg-foreground text-white pt-[9.5px] pb-[9.69px] px-[16px] hover:opacity-90",
  },
  {
    trackLabel: "TRACK 03 · NON-MONETARY GIVING",
    dotClass: "bg-muted",
    bulletClass: "text-muted",
    title: "Cohort Office Hours & Mock Loops",
    description:
      "Give an hour of your week. Review sophomore resumes, run mock systems design loops for pre-final years, or deliver a guest lecture on production architectures.",
    bullets: [
      "45-min asynchronous or Zoom sessions",
      "Integrated with Alumni Directory ledger",
      "140+ active alumni mentors registered",
    ],
    ctaLabel: "Register as a Mentor →",
    ctaHref: "/directory",
    ctaClass:
      "border border-border bg-surface text-foreground pt-[10.5px] pb-[10.69px] px-[17px] hover:border-foreground",
  },
];

const governanceTenets = [
  {
    kicker: "01 / PUBLIC DISCLOSURE",
    title: "Complete Ledger Transparency",
    body: "Every quarterly receipt and disbursement is itemized without personally identifying sensitive student family data. Audited sheets are published every 90 days.",
  },
  {
    kicker: "02 / PEER OVERSIGHT",
    title: "Independent Selection Committee",
    body: "Applications are reviewed by a rotating council of 5 alumni volunteers alongside one faculty observer from the Academic Council to ensure impartial, merit-driven awards.",
  },
  {
    kicker: "03 / DEDICATED TRUST",
    title: "Non-Commercial Charter",
    body: "Funds are maintained in an escrow trust account solely earmarked for educational disbursements, with banking fees underwritten by Axios Society.",
  },
];

const faqItems = [
  {
    question: "How are scholarship and grant recipients selected?",
    answer:
      "Student applications are reviewed each semester by the rotating 5-member alumni selection council alongside a faculty observer from the Academic Council, balancing financial need and verified project or academic milestones.",
  },
  {
    question:
      "Can I earmark my contribution for specific branches (e.g. CSAI, ECE)?",
    answer:
      "Yes. Contributors sponsoring Track 01 or Track 02 grants can designate a cohort track—such as CSAI research stipends, ECE hardware boards, or general need-based tuition relief—recorded in the quarterly ledger.",
  },
  {
    question: "Are contributions tax-deductible?",
    answer:
      "Receipts are issued with complete trust documentation once escrow processing is enabled; official 80G and cross-border deduction eligibility details will be published alongside each annual financial dispatch.",
  },
  {
    question:
      "I live outside India (US/Europe/UK) — can I contribute via wire or Stripe?",
    answer:
      "International alumni can coordinate SWIFT wire transfers or multi-currency pledges through the Endowment Secretariat while direct international checkout rails are finalized.",
  },
  {
    question: "How can I mentor without financial contribution?",
    answer:
      "Use the Mentor registration track to join the Alumni Directory mentorship roster, offering 45-minute portfolio reviews, mock systems design loops, or guest engineering sessions.",
  },
];

export default function GivingPage() {
  return (
    <div className="bg-background text-foreground">
      {/* SECTION 1: ARCHIVE KICKER & EDITORIAL HERO */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-[1280px] px-6 py-[64px] lg:px-[48px] lg:pt-[96px] lg:pb-[97px]">
          <div className="flex max-w-[896px] flex-col items-start gap-[23.4px] pt-[1.41px]">
            <div className="inline-flex items-center gap-[12px] rounded-[2px] border border-border bg-surface px-[12px] py-[4px]">
              <span
                className="size-[8px] shrink-0 rounded-[12px] bg-accent"
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                ENDOWMENT &amp; STUDENT INITIATIVE · VOL. 2026 / 04 · CHAK
                GANJARIA CAMPUS
              </span>
            </div>

            <h1 className="pt-[0.59px] font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
              Support the next generation of IIITL builders.
            </h1>

            <p className="max-w-[768px] pb-[0.63px] text-[18px] font-normal leading-[29.25px] tracking-[-0.09px] text-muted">
              Every batch that graduates from IIIT Lucknow leaves behind an
              institute younger than themselves. The IIITL Alumni Endowment is
              a transparent, community-governed fund administered with Axios to
              remove financial friction for promising undergraduates — providing
              tuition assistance, open-source hardware stipends, and research
              travel grants.
            </p>

            <div className="flex flex-wrap items-center gap-[24px] pt-[16.6px]">
              <Link
                href="#tracks"
                className="inline-flex items-center gap-[8px] rounded-[4px] bg-accent px-[20px] py-[12px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>Contribute to the Fund</span>
                <Image
                  src="/figma/giving/icon-arrow-right-white.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="size-[16px] shrink-0"
                />
              </Link>
              <Link
                href="#governance"
                className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors hover:text-accent"
              >
                Read Annual Financial Dispatches →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TRANSPARENT IMPACT LEDGER (HORIZONTAL METRICS STRIP) */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 px-6 lg:grid-cols-3 lg:px-[48px]">
          {metrics.map((metric, idx) => (
            <div
              key={metric.label}
              className={`flex flex-col justify-between gap-[18.84px] pt-[39px] pb-[40px] ${
                idx === 0
                  ? "lg:pr-[32px]"
                  : idx === 1
                    ? "border-t border-border lg:border-t-0 lg:border-l lg:pr-[32px] lg:pl-[33px]"
                    : "border-t border-border lg:border-t-0 lg:border-l lg:pl-[33px]"
              }`}
            >
              <div className="flex flex-col gap-[8px]">
                <span
                  className={`text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] ${metric.labelClass}`}
                >
                  {metric.label}
                </span>
                <span className="font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
                  {metric.value}
                </span>
              </div>
              <p className="pt-[11px] pb-[0.84px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                {metric.caption}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: THREE GIVING TRACKS */}
      <section id="tracks" className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-[48px] px-6 py-[72px] lg:px-[48px] lg:pt-[95px] lg:pb-[97px]">
          <div className="flex max-w-[672px] flex-col gap-[8px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-accent">
              CONTRIBUTION TRACKS
            </span>
            <h2 className="font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
              Three ways to build institutional momentum.
            </h2>
            <p className="pt-[3px] text-[15px] font-normal leading-[23.25px] text-muted">
              Whether through capital or weekly mentorship, your involvement
              shapes student trajectories.
            </p>
          </div>

          <div className="grid grid-cols-1 border border-border bg-background lg:grid-cols-3">
            {givingTracks.map((track, idx) => (
              <article
                key={track.title}
                className={`flex flex-col justify-between p-[32px] lg:p-[40px] ${
                  idx > 0
                    ? "border-t border-border lg:border-t-0 lg:border-l lg:pl-[41px]"
                    : ""
                }`}
              >
                <div className="flex flex-col gap-[12px] pb-[32px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                      {track.trackLabel}
                    </span>
                    <span
                      className={`size-[8px] shrink-0 rounded-[12px] ${track.dotClass}`}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="pt-[4px] font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                    {track.title}
                  </h3>

                  <p className="pb-[12px] text-[15px] font-normal leading-[24.38px] text-muted">
                    {track.description}
                  </p>

                  <ul className="flex flex-col gap-[8px] border-y border-border py-[17px]">
                    {track.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-[8px] text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-foreground"
                      >
                        <span
                          className={`shrink-0 font-[family-name:var(--font-symbol)] ${track.bulletClass}`}
                          aria-hidden="true"
                        >
                          ▪
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={track.ctaHref}
                  className={`inline-flex w-full items-center justify-center rounded-[4px] text-center text-[14px] font-medium leading-[18.2px] tracking-[0.14px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${track.ctaClass}`}
                >
                  {track.ctaLabel}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: FEATURED BENEFICIARY SPOTLIGHT / DISPATCH NOTE */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-6 py-[64px] lg:px-[48px] lg:pt-[80px] lg:pb-[81px]">
          <div className="grid grid-cols-1 items-center gap-[40px] lg:grid-cols-12">
            {/* Left: Visual & Caption Plate */}
            <div className="lg:col-span-7">
              <div className="border border-border bg-background p-[9px]">
                <div className="relative h-[280px] w-full overflow-hidden sm:h-[384px]">
                  <Image
                    src="/figma/giving/lab-recipients.png"
                    alt="Autonomous Systems Lab team at IIIT Lucknow"
                    fill
                    sizes="(min-width: 1024px) 676px, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="flex items-start gap-[12px] px-[4px] pt-[12px]">
                <div className="shrink-0 pt-[1px] pr-[4px] text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent">
                  <div>FIG.</div>
                  <div>04</div>
                </div>
                <p className="text-[13px] italic font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                  AY 2025–26 Grant Recipients: The Autonomous Systems Lab team
                  in the campus library after receiving a ₹85,000 Axios hardware
                  stipend for robotics testbeds.
                </p>
              </div>
            </div>

            {/* Right: Donor Commentary / Letter */}
            <div className="lg:col-span-5">
              <div className="flex flex-col gap-[11px] border-l-2 border-accent pt-[7px] pb-[8px] pl-[26px]">
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
                  DISPATCH FROM THE FIELD · CLASS OF 2017
                </span>

                <blockquote className="font-serif text-[22px] font-normal leading-[35.75px] text-foreground">
                  “When our batch began in 2015, we didn’t have established labs
                  or senior networks. Building this fund ensures that no student
                  with ambition ever has to hesitate before ordering an FPGA
                  board or submitting to a premier conference.”
                </blockquote>

                <div className="flex items-center gap-[12px] pt-[13px]">
                  <div className="flex size-[32px] shrink-0 items-center justify-center rounded-[12px] bg-accent/10 text-[11px] font-semibold leading-[13.2px] tracking-[0.88px] text-accent">
                    AK
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground">
                      Aayush Kaul
                    </span>
                    <span className="text-[13px] font-normal leading-[18.85px] tracking-[0.065px] text-muted">
                      Staff Systems Architect · CSE ’17 Cohort
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: GOVERNANCE, TRANSPARENCY & FAQ SECTION */}
      <section id="governance" className="bg-background">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-[48px] px-6 py-[72px] lg:px-[48px] lg:pt-[95px] lg:pb-[96px]">
          <div className="flex flex-col gap-[8px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
              INSTITUTIONAL INTEGRITY
            </span>
            <h2 className="font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
              Open Governance &amp; Audits
            </h2>
          </div>

          <div className="grid grid-cols-1 items-start gap-[48px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-[56px]">
            {/* Left Column: Custodianship Principles */}
            <div className="flex flex-col">
              <div className="flex flex-col gap-[11.39px]">
                <h3 className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                  The Principles of Alumni Custodianship
                </h3>
                <p className="text-[15px] font-normal leading-[24.38px] text-muted">
                  The IIITL Alumni Endowment is organized independently of
                  commercial interests to ensure absolute alignment with student
                  welfare.
                </p>
              </div>

              {governanceTenets.map((tenet) => (
                <div key={tenet.kicker} className="pt-[32px]">
                  <div className="flex flex-col gap-[4px] border-t border-border pt-[16px]">
                    <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-accent">
                      {tenet.kicker}
                    </span>
                    <h4 className="text-[14px] font-semibold leading-[18.2px] tracking-[0.14px] text-foreground">
                      {tenet.title}
                    </h4>
                    <p className="text-[13px] font-normal leading-[21.13px] tracking-[0.065px] text-muted">
                      {tenet.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Column: Accordion FAQ */}
            <div aria-label="Endowment frequently asked questions">
              {faqItems.map((item) => (
                <details
                  key={item.question}
                  className="faq-item group border-t border-border"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-[12px] py-[20.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    <span className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
                      {item.question}
                    </span>
                    <Image
                      src="/figma/giving/icon-chevron-down.svg"
                      alt=""
                      width={20}
                      height={20}
                      className="size-[20px] shrink-0 transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>
                  <p className="pb-[20px] pr-[36px] text-[14px] font-normal leading-[22px] text-muted">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: FINAL EDITORIAL CALLOUT BANNER */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-[24px] px-6 py-[48px] sm:flex-row sm:items-center lg:px-[48px] lg:pt-[49px] lg:pb-[48px]">
          <div className="flex flex-col gap-[4px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
              QUESTIONS &amp; INSTITUTIONAL PARTNERSHIPS
            </span>
            <p className="font-serif text-[22px] font-medium leading-[28.6px] text-foreground">
              Need custom corporate matching or endowed chairs?
            </p>
          </div>

          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center gap-[8px] rounded-[4px] border border-border bg-background px-[21px] py-[11px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-foreground transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span>Speak with the Secretariat</span>
            <Image
              src="/figma/giving/icon-mail.svg"
              alt=""
              width={16}
              height={16}
              className="size-[16px] shrink-0"
            />
          </Link>
        </div>
      </section>
    </div>
  );
}
