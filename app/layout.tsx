import type { Metadata } from "next";
import { DM_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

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

export default function RootLayout({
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
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
