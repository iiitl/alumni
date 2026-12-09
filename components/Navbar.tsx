"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const navLinks: { href: string; label: string }[] = [
  { href: "/directory", label: "Directory" },
  { href: "/events", label: "Events" },
  { href: "/jobs", label: "Jobs" },
  { href: "/news", label: "News" },
  { href: "/giving", label: "Give Back" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background-95 backdrop-blur-[4px]">
      <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between px-6 lg:px-[48px]">
        <Link href="/" className="flex items-center gap-[12px]">
          <Image
            src="/IIITL_LOGO.svg"
            alt="IIIT Lucknow Alumni Network Logo"
            width={32}
            height={32}
            priority
            className="h-8 w-auto shrink-0"
          />
          <div className="flex flex-col">
            <span className="font-serif text-[22px] font-semibold leading-[22px] tracking-[-0.55px] text-foreground">
              IIITL Alumni
            </span>
            <span className="pt-px text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.55px] text-muted">
              EST. 2015 · LUCKNOW
            </span>
          </div>
        </Link>

        <nav className="hidden h-full items-center gap-[32px] lg:flex">
          {navLinks.map((l) => {
            const isActive =
              pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  isActive
                    ? "border-b-2 border-accent pt-[3.5px] pb-[5.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-accent"
                    : "pt-[3.5px] pb-[3.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-muted transition-colors hover:text-foreground"
                }
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-[16px]">
          <Link
            href="/login"
            className="hidden text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-muted transition-colors hover:text-foreground sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center rounded-[4px] bg-foreground px-[16px] pt-[7.5px] pb-[7.69px] text-[14px] font-medium leading-[18.2px] tracking-[0.14px] text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90"
          >
            Join Network
          </Link>
          <div className="hidden border-l border-border pl-[9px] sm:flex">
            <Link
              href="/login"
              aria-label="Member account"
              className="relative block size-[32px] overflow-hidden rounded-[12px] border border-border"
            >
              <Image
                src="/figma/pooja-nambiar.png"
                alt=""
                width={32}
                height={32}
                priority
                className="size-full object-cover"
              />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
