"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOutUser } from "@/app/login/actions";
import type { MemberRole, SystemRole } from "@/lib/rbac";

const navLinks: { href: string; label: string }[] = [
  { href: "/directory", label: "Directory" },
  { href: "/events", label: "Events" },
  { href: "/mentorship", label: "Mentorship" },
  { href: "/gallery", label: "Gallery" },
  { href: "/giving", label: "Give Back" },
  { href: "/about", label: "About" },
];

/** "Aarav Mehta" → "AM"; falls back to the email's first letter. */
function initialsOf(name?: string | null, email?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length > 0) {
    const picked = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
    return picked.map((part) => part[0]).join("").toUpperCase();
  }
  return (email ?? "?")[0].toUpperCase();
}

/** The signed-in member, as the root layout reads it from the session. */
export type NavUser = {
  name: string | null;
  email: string | null;
  role?: SystemRole;
  memberRole?: MemberRole | null;
};

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const isAdminOrOwner = user?.role === "admin" || user?.role === "owner";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background-95 backdrop-blur-[4px]">
      <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between gap-4 px-6 lg:px-[48px]">
        <Link href="/" className="flex shrink-0 items-center gap-[12px]">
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

        <nav className="hidden h-full items-center gap-[20px] xl:flex">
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

        {user ? (
          <div className="flex items-center gap-[14px]">
            <Link
              href="/dashboard"
              className={`text-[13px] font-medium transition-colors ${
                pathname.startsWith("/dashboard")
                  ? "text-accent"
                  : "text-foreground hover:text-accent"
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/messages"
              className={`hidden text-[13px] font-medium transition-colors sm:inline-flex ${
                pathname.startsWith("/messages")
                  ? "text-accent"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Messages
            </Link>
            {isAdminOrOwner && (
              <Link
                href="/admin"
                className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase transition-colors ${
                  pathname.startsWith("/admin")
                    ? "border-accent bg-accent text-white"
                    : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20"
                }`}
              >
                {user.role === "owner" ? "Owner" : "Admin"}
              </Link>
            )}
            <form action={signOutUser}>
              <button
                type="submit"
                className="inline-flex cursor-pointer text-[13px] font-medium text-muted transition-colors hover:text-foreground"
              >
                Sign out
              </button>
            </form>
            <Link
              href="/profile"
              title={user.name ?? user.email ?? "Profile"}
              aria-label={`Profile for ${user.name ?? user.email ?? "member"}`}
              className="hidden size-[32px] items-center justify-center rounded-[12px] border border-border bg-surface text-[12px] font-semibold tracking-[0.55px] text-foreground transition-colors hover:border-foreground sm:flex"
            >
              {initialsOf(user.name, user.email)}
            </Link>
          </div>
        ) : (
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
          </div>
        )}
      </div>
    </header>
  );
}
