import type { Metadata } from "next";
import { DM_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { connection } from "next/server";
import { auth } from "@/auth";
import type { NavUser } from "@/components/Navbar";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: {
    default: "IIITL Alumni — A community hub for IIIT Lucknow",
    template: "%s — IIITL Alumni",
  },
  description:
    "A community-built hub for IIIT Lucknow alumni and students to find each other, share opportunities, and stay in touch after graduation.",
  openGraph: {
    title: "IIITL Alumni",
    description:
      "A community hub for IIIT Lucknow alumni and students — directory, events, news, and jobs.",
    type: "website",
    images: ["/IIITL_LOGO.png"],
  },
};

/** Who is signed in, for the navbar. A broken session shows as signed out. */
async function getNavUser(): Promise<NavUser | null> {
  // Outside the try: during the build this ends prerendering (pages render per
  // request), and catching it would bake a signed-out navbar into every page.
  await connection();
  try {
    const session = await auth();
    if (!session?.user) return null;
    return { name: session.user.name ?? null, email: session.user.email ?? null };
  } catch (error) {
    console.error({ severity: "ERROR", event: "SESSION_READ_FAILED", error });
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${newsreader.variable} antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-background text-foreground">
        <Navbar user={await getNavUser()} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
