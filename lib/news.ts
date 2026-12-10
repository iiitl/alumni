import fs from "node:fs/promises";
import path from "node:path";

export type NewsPost = {
  slug: string;
  title: string;
  date: string;
  category: string;
  subCategory: string;
  author: string;
  readTime: string;
  excerpt: string;
  thumbnail: string | null;
  body: string;
};

const NEWS_DIR = path.join(process.cwd(), "content", "news");

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { meta: {}, body: normalized };
  }
  const end = normalized.indexOf("\n---\n", 4);
  if (end === -1) {
    return { meta: {}, body: normalized };
  }

  const headerBlock = normalized.slice(4, end);
  const body = normalized.slice(end + 5).trim();
  const meta: Record<string, string> = {};

  for (const line of headerBlock.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = stripQuotes(line.slice(colon + 1));
    if (key) meta[key] = val;
  }
  return { meta, body };
}

export async function getAllNews(): Promise<NewsPost[]> {
  let files: string[];
  try {
    files = await fs.readdir(NEWS_DIR);
  } catch {
    return [];
  }

  const mdxFiles = files.filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));
  const posts = await Promise.all(
    mdxFiles.map(async (file) => {
      const slug = file.replace(/\.mdx?$/, "");
      const raw = await fs.readFile(path.join(NEWS_DIR, file), "utf-8");
      const { meta, body } = parseFrontmatter(raw);
      return {
        slug,
        title: meta.title || slug,
        date: meta.date || "2026-01-01",
        category: meta.category || "Community",
        subCategory: meta.subCategory || "DISPATCH",
        author: meta.author || "Axios Editorial Desk",
        readTime: meta.readTime || "3 min read",
        excerpt: meta.excerpt || "",
        thumbnail: meta.thumbnail || null,
        body,
      } satisfies NewsPost;
    })
  );

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getNewsBySlug(slug: string): Promise<NewsPost | null> {
  const all = await getAllNews();
  return all.find((p) => p.slug === slug) ?? null;
}

export type MdxBlock =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "blockquote"; text: string }
  | { type: "p"; text: string };

/** Parses markdown/MDX blocks cleanly into safe structured blocks without eval. */
export function parseMdxBlocks(body: string): MdxBlock[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: MdxBlock[] = [];
  let listItems: string[] = [];
  let paragraphLines: string[] = [];

  function flushParagraph() {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "p", text: paragraphLines.join(" ").trim() });
      paragraphLines = [];
    }
  }
  function flushList() {
    if (listItems.length > 0) {
      blocks.push({ type: "ul", items: listItems });
      listItems = [];
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h2", text: line.slice(3).trim() });
    } else if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h3", text: line.slice(4).trim() });
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      flushParagraph();
      listItems.push(line.slice(2).trim());
    } else if (line.startsWith("> ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "blockquote", text: line.slice(2).trim() });
    } else {
      flushList();
      paragraphLines.push(line);
    }
  }
  flushParagraph();
  flushList();

  return blocks;
}
