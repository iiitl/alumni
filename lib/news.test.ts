import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMdxBlocks } from "@/lib/news";

describe("parseMdxBlocks", () => {
  it("parses headings, paragraphs, blockquotes, and bullet lists", () => {
    const blocks = parseMdxBlocks(`
## Section Title

First paragraph line
second line.

> Quoted text

- Item one
- Item two
`);
    assert.deepEqual(blocks, [
      { type: "h2", text: "Section Title" },
      { type: "p", text: "First paragraph line second line." },
      { type: "blockquote", text: "Quoted text" },
      { type: "ul", items: ["Item one", "Item two"] },
    ]);
  });
});
