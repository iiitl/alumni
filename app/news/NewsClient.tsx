"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import type { NewsPost } from "@/lib/news";

const categoryTabs = ["All", "Announcement", "Spotlight", "Community", "Research"] as const;
type NewsCategoryTab = (typeof categoryTabs)[number];

export default function NewsClient({ news }: { news: NewsPost[] }) {
  const leadStory = news[0] ?? null;
  const restStories = news.slice(1);

  const [activeTab, setActiveTab] = useState<NewsCategoryTab>("All");
  const [digestEmail, setDigestEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribedMessage, setSubscribedMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const visibleStories = useMemo(() => {
    if (activeTab === "All") return restStories;
    return news.filter((story) => story.category === activeTab);
  }, [activeTab, news, restStories]);

  async function handleSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = digestEmail.trim();
    if (!cleaned) return;
    setSubscribing(true);
    setSubscribedMessage(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSubscribedMessage({
          ok: false,
          text: data.error ?? "Subscription failed.",
        });
        return;
      }
      setSubscribedMessage({
        ok: true,
        text: `Subscribed ${cleaned} to the Quarterly Ledger dispatch.`,
      });
      setDigestEmail("");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-[32px] px-6 py-[48px] lg:px-[48px] lg:py-[56px]">
        <section className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-y-2 border-b border-border pb-[11px]">
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
              CHRONICLE &amp; DISPATCHES · MDX REPOSITORY ARCHIVE
            </span>
            <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[0.88px] text-muted">
              {news.length} PUBLISHED DISPATCHES
            </span>
          </div>

          <div className="flex flex-col justify-between gap-6 pt-[24px] pb-[24px] lg:flex-row lg:items-end">
            <div className="flex max-w-[672px] flex-col gap-[7px]">
              <h1 className="font-serif text-[44px] font-normal leading-[1.1] tracking-[-1.12px] text-foreground sm:text-[56px] sm:leading-[61.6px]">
                News &amp; Dispatches
              </h1>
              <p className="max-w-[672px] text-[18px] font-normal leading-[29.7px] tracking-[-0.09px] text-muted">
                Announcements, alumni milestones, research treatises, and recorded transmissions
                from the IIIT Lucknow community.
              </p>
            </div>

            <Link
              href="/contact"
              className="inline-flex w-fit shrink-0 items-center gap-[8px] rounded-[2px] border border-border bg-white px-[17px] py-[9px] text-[11px] font-semibold uppercase tracking-[0.55px] text-foreground transition-colors hover:border-foreground"
            >
              <span>SUBMIT A STORY</span>
            </Link>
          </div>
        </section>

        <nav
          aria-label="Dispatch categories"
          className="flex items-center gap-[16px] overflow-x-auto border-y border-border py-[12px]"
        >
          {categoryTabs.map((tab) => {
            const isActive = activeTab === tab;
            const count =
              tab === "All"
                ? news.length
                : news.filter((s) => s.category === tab).length;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab)}
                className={`flex shrink-0 cursor-pointer items-center gap-[6px] px-[10px] text-[14px] transition-colors ${
                  isActive
                    ? "border-b-2 border-accent pb-1 font-semibold text-foreground"
                    : "font-medium text-muted hover:text-foreground"
                }`}
              >
                <span>{tab}</span>
                <span className="font-mono text-xs text-muted">({count})</span>
              </button>
            );
          })}
        </nav>

        {leadStory && activeTab === "All" && (
          <section className="rounded-[2px] border border-border bg-[#f5f3ed] p-6 lg:p-[33px]">
            <div className="grid grid-cols-1 items-center gap-[32px] lg:grid-cols-12">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-border bg-[#e4e2dd] lg:col-span-7">
                <Image
                  src={leadStory.thumbnail ?? "/figma/news/lead-hardware-lab.png"}
                  alt={leadStory.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 632px, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="flex h-full flex-col justify-between lg:col-span-5">
                <div className="space-y-3">
                  <div className="font-mono text-[11px] font-semibold text-accent uppercase">
                    {leadStory.category} · {leadStory.date}
                  </div>
                  <Link href={`/news/${leadStory.slug}`} className="block hover:text-brand">
                    <h2 className="font-serif text-3xl font-normal leading-tight text-foreground sm:text-4xl">
                      {leadStory.title}
                    </h2>
                  </Link>
                  <p className="text-[15px] leading-relaxed text-muted">{leadStory.excerpt}</p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <span className="font-mono text-[11px] text-muted uppercase">
                    {leadStory.author} · {leadStory.readTime}
                  </span>
                  <Link
                    href={`/news/${leadStory.slug}`}
                    className="text-sm font-medium text-accent hover:underline"
                  >
                    Read full story →
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="grid grid-cols-1 items-start gap-[40px] lg:grid-cols-12">
          <div className="divide-y divide-border lg:col-span-8">
            {visibleStories.map((story) => (
              <article key={story.slug} className="flex flex-col gap-3 py-6">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase">
                  <span className="text-brand">{story.date}</span>
                  <span className="text-muted">·</span>
                  <span className="text-muted">{story.category}</span>
                  <span className="text-muted">·</span>
                  <span className="text-muted">{story.subCategory}</span>
                </div>
                <Link href={`/news/${story.slug}`} className="hover:text-brand">
                  <h3 className="font-serif text-2xl font-medium text-foreground">{story.title}</h3>
                </Link>
                <p className="text-sm leading-relaxed text-muted">{story.excerpt}</p>
                <div className="font-mono text-[11px] text-muted uppercase">
                  {story.author} · {story.readTime}
                </div>
              </article>
            ))}
          </div>

          <aside className="rounded-[2px] border border-border bg-surface p-6 lg:col-span-4">
            <span className="font-mono text-[11px] font-semibold text-muted uppercase">
              QUARTERLY LEDGER
            </span>
            <h4 className="mt-2 font-serif text-2xl font-medium">Stay in the loop</h4>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Subscribe to receive quarterly alumni essays, research papers, and campus dispatches.
            </p>

            <form onSubmit={handleSubscribe} className="mt-4 space-y-2.5">
              <input
                type="email"
                required
                value={digestEmail}
                onChange={(e) => setDigestEmail(e.target.value)}
                placeholder="you@iiitl.ac.in"
                className="w-full rounded-[2px] border border-border bg-white px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="w-full cursor-pointer rounded-[2px] bg-accent px-4 py-2 font-mono text-[11px] font-semibold text-white uppercase hover:opacity-90 disabled:opacity-50"
              >
                {subscribing ? "Subscribing..." : "Subscribe to Digest"}
              </button>
              {subscribedMessage && (
                <p
                  role="status"
                  className={`rounded-[2px] border px-3 py-2 text-xs ${
                    subscribedMessage.ok
                      ? "border-status-active/30 bg-status-active/10 text-status-active"
                      : "border-accent/30 bg-accent/10 text-accent"
                  }`}
                >
                  {subscribedMessage.text}
                </p>
              )}
            </form>
          </aside>
        </section>
      </div>
    </div>
  );
}
