import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_SECTIONS, parseGivingInput } from "@/lib/giving-input";

function error(input: unknown): string {
  const result = parseGivingInput(input);
  assert.equal(result.ok, false);
  return result.ok ? "" : result.error;
}

describe("parseGivingInput", () => {
  it("accepts an empty page", () => {
    assert.deepEqual(parseGivingInput({}), { ok: true, value: { sections: [] } });
  });

  it("rejects a body that isn't an object", () => {
    assert.match(error(null), /Invalid request/);
    assert.match(error("sections"), /Invalid request/);
  });

  it("ignores any bank details sent, which are fixed in code", () => {
    assert.deepEqual(parseGivingInput({ account: { accountNumber: "1234" } }), {
      ok: true,
      value: { sections: [] },
    });
  });

  it("keeps sections in order, drops blank ones and keeps line breaks in the text", () => {
    const result = parseGivingInput({
      sections: [
        { title: " Tax receipts ", body: "Email us.\r\n\r\nWe reply in a week. " },
        { title: "", body: "   " },
        { title: "Where it goes" },
      ],
    });
    assert.ok(result.ok);
    assert.deepEqual(result.value.sections, [
      { title: "Tax receipts", body: "Email us.\n\nWe reply in a week." },
      { title: "Where it goes", body: "" },
    ]);
  });

  it("rejects sections without a heading, too long or too many", () => {
    assert.match(error({ sections: [{ title: "", body: "Text" }] }), /needs a heading/);
    assert.match(error({ sections: [{ title: "x".repeat(121), body: "" }] }), /heading is too long/);
    assert.match(error({ sections: [{ title: "T", body: "x".repeat(5001) }] }), /text is too long/);
    assert.match(error({ sections: [{ title: 1 }] }), /invalid/);
    assert.match(error({ sections: "none" }), /Sections are invalid/);
    const many = Array.from({ length: MAX_SECTIONS + 1 }, (_, i) => ({ title: `S${i}`, body: "" }));
    assert.match(error({ sections: many }), /at most/);
  });
});
