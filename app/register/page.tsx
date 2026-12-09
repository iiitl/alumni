import Image from "next/image";
import Link from "next/link";
import RegisterForm from "@/app/register/RegistrationForm";

export const metadata = { title: "Join the network" };

const MEMBERSHIP_BENEFITS = [
  {
    code: "01 · Searchable Directory",
    tag: "VERIFIED",
    description:
      "Find batchmates, mentors, and seniors across cities, research labs, and frontier engineering companies.",
  },
  {
    code: "02 · Alumni Jobs & Referrals",
    tag: "DIRECT DESK",
    description:
      "Access internal hiring postings and direct referrals shared directly by IIITL graduates with 94% response benchmark.",
  },
  {
    code: "03 · Reunions & City Meetups",
    tag: "GLOBAL",
    description:
      "RSVP to annual on-campus homecomings and regional founder dinners in Bengaluru, SF Bay Area, Delhi-NCR, and London.",
  },
] as const;

const MEMBER_AVATARS = [
  "/figma/directory/meera-iyer.png",
  "/figma/directory/siddharth-rao.png",
  "/figma/directory/pooja-nambiar.png",
] as const;

export default function RegisterPage() {
  return (
    <div className="flex min-h-[calc(100dvh-64px)] w-full flex-col bg-background lg:min-h-[1024px] lg:flex-row">
      <aside className="relative flex w-full flex-col justify-between overflow-hidden border-b border-border bg-brand p-8 sm:p-12 lg:w-[40%] lg:min-w-[440px] lg:border-r lg:border-b-0 lg:py-[56px] lg:pr-[57px] lg:pl-[56px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              "radial-gradient(36px 72px at 50% 50%, var(--background) 98%, transparent 100%)",
          }}
        />

        <div className="relative flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-[12px]">
            <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[2px] border border-background/20 bg-background/10 shadow-button backdrop-blur-[4px]">
              <img
                src="/figma/register/e2231.svg"
                alt=""
                width={22}
                height={22}
                className="size-[22px]"
                aria-hidden="true"
              />
            </span>
            <span className="flex flex-col gap-[4px]">
              <span className="block font-serif text-[20px] leading-[20px] font-semibold tracking-[-0.5px] text-background">
                IIITL Alumni
              </span>
              <span className="block font-mono text-[10px] leading-[15px] tracking-[0.5px] text-background/70 uppercase">
                EST. 2015 · LUCKNOW
              </span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-[6px] rounded-[4px] border border-background/20 bg-background/10 px-[11px] py-[5px] font-mono text-[12px] leading-[16px] text-background/80 transition-colors hover:bg-background/15 hover:text-background"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="relative my-12 flex flex-col gap-[28px] lg:my-0">
          <div className="flex flex-col gap-[7.3px]">
            <p className="font-mono text-[11px] leading-[16.5px] font-medium tracking-[1.1px] text-accent-200 uppercase">
              ARCHIVAL REGISTRY
            </p>
            <h2 className="pt-[0.7px] font-serif text-[36px] leading-[40px] font-normal text-background">
              What you get as a member
            </h2>
            <p className="max-w-[384px] pb-[0.75px] text-[12px] leading-[19.5px] text-background/75">
              Join 1,200+ verified alumni and students from batches &apos;15 through &apos;26
              shaping the technical future of IIIT Lucknow.
            </p>
          </div>

          <ul className="divide-y divide-background/15 border-y border-background/15 py-px">
            {MEMBERSHIP_BENEFITS.map((item, idx) => (
              <li
                key={item.code}
                className={
                  idx === 0
                    ? "flex flex-col gap-[3.25px] py-[16px]"
                    : "flex flex-col gap-[3.25px] pt-[17px] pb-[16px]"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] leading-[16px] font-semibold tracking-[0.3px] text-accent-200">
                    {item.code}
                  </span>
                  <span className="font-mono text-[10px] leading-[15px] text-background/50 uppercase">
                    {item.tag}
                  </span>
                </div>
                <p className="pb-[0.75px] text-[12px] leading-[19.5px] text-background/85">
                  {item.description}
                </p>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-[12px] pt-[4px]">
            <div className="flex items-start -space-x-[8px]" aria-hidden="true">
              {MEMBER_AVATARS.map((src) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  width={28}
                  height={28}
                  className="size-[28px] shrink-0 rounded-full object-cover ring-2 ring-brand"
                />
              ))}
            </div>
            <span className="font-mono text-[12px] leading-[16px] text-background/80">
              Active across 12 countries
            </span>
          </div>
        </div>

        <div className="relative border-t border-background/15 pt-[25px]">
          <p className="font-mono text-[11px] leading-[16.5px] tracking-[0.275px] text-background/70 uppercase">
            OPEN TO IIIT LUCKNOW ALUMNI &amp; CURRENT STUDENTS.
          </p>
        </div>
      </aside>

      <section className="flex flex-1 items-center justify-center bg-background px-6 py-12 sm:p-[64px]">
        <div className="flex w-full max-w-[460px] flex-col gap-[24px]">
          <div className="flex flex-col gap-[7.4px] pt-[2px]">
            <div className="flex items-center gap-[8px]">
              <span className="inline-flex items-center rounded-[4px] border border-border bg-surface px-[11px] py-[3px] font-mono text-[11px] leading-[16.5px] font-semibold tracking-[1.1px] text-accent uppercase">
                CREATE PROFILE
              </span>
              <span className="font-mono text-[10px] leading-[15px] text-muted">
                Registry Form #09
              </span>
            </div>

            <h1 className="pt-[0.6px] font-serif text-[36px] leading-[40px] font-semibold tracking-[-0.9px] text-foreground">
              Join the IIITL Alumni Network
            </h1>

            <p className="text-[14px] leading-[22.75px] text-muted">
              Create your profile to access the directory, attend events, post jobs, and stay in
              the loop.
            </p>
          </div>

          <RegisterForm />

          <p className="border-t border-border pt-[13px] text-center text-[12px] leading-[16px] text-muted">
            Already a member?{" "}
            <Link
              href="/login"
              className="font-medium text-accent underline decoration-accent/70 underline-offset-2 transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
          </p>

          <div className="rounded-[4px] border border-border bg-surface/70 p-[13px]">
            <p className="font-mono text-[11px] leading-[17.88px] text-muted">
              <strong className="font-semibold text-foreground">CUSTODIANSHIP NOTICE:</strong>{" "}
              Verification is performed against institute graduation archives. Student data is never
              commercialized, sold, or shared with third-party recruiting agencies.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
