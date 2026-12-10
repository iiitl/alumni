import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { getAllNews, getNewsBySlug, parseMdxBlocks } from "@/lib/news";

export async function generateStaticParams() {
  const all = await getAllNews();
  return all.map((n) => ({ slug: n.slug }));
}

export default async function NewsDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const item = await getNewsBySlug(slug);
  if (!item) notFound();

  const blocks = parseMdxBlocks(item.body);

  return (
    <article>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <Link href="/news" className="text-sm font-medium text-brand hover:underline">
            ← All news
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-600">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="text-muted">{item.subCategory}</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            {item.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
            <time dateTime={item.date}>
              {new Date(`${item.date}T00:00:00Z`).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </time>
            <span>·</span>
            <span>{item.author}</span>
            <span>·</span>
            <span>{item.readTime}</span>
          </div>
        </div>
      </div>

      <Section className="py-12">
        <div className="mx-auto max-w-3xl space-y-6">
          {item.thumbnail && (
            <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border border-border bg-surface">
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                sizes="(min-width: 768px) 768px, 100vw"
                className="object-cover"
              />
            </div>
          )}

          <p className="text-xl font-medium leading-relaxed text-foreground">
            {item.excerpt}
          </p>

          <div className="space-y-4 border-t border-border pt-6 text-base leading-relaxed text-foreground/90">
            {blocks.map((block, idx) => {
              if (block.type === "h2") {
                return (
                  <h2 key={idx} className="pt-4 font-serif text-2xl font-medium text-foreground">
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "h3") {
                return (
                  <h3 key={idx} className="pt-2 font-serif text-xl font-medium text-foreground">
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "blockquote") {
                return (
                  <blockquote
                    key={idx}
                    className="border-l-2 border-accent pl-4 font-serif text-lg italic text-muted"
                  >
                    {block.text}
                  </blockquote>
                );
              }
              if (block.type === "ul") {
                return (
                  <ul key={idx} className="list-disc space-y-1.5 pl-6 text-muted">
                    {block.items.map((li, i) => (
                      <li key={i}>{li}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={idx} className="text-muted">
                  {block.text}
                </p>
              );
            })}
          </div>
        </div>
      </Section>
    </article>
  );
}
