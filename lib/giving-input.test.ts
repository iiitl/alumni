import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_SECTIONS, parseGivingInput } from "@/lib/giving-input";

function error(input: unknown): string {
  const result = parseGivingInput(input);
  assert.equal(result.ok, false);
  return result.ok ? "" : result.error;
}

describe("parseGivingInput", () => {
  it("keeps only the filled-in account fields, trimmed, with the IFSC code in capitals", () => {
    const result = parseGivingInput({
      account: {
        holderName: "  IIIT Lucknow   Alumni Fund ",
        accountNumber: " 1234 5678 9012 ",
        ifsc: "sbin0001234",
        bankName: "",
        upiId: null,
      },
    });
    assert.deepEqual(result, {
      ok: true,
      value: {
        account: {
          holderName: "IIIT Lucknow Alumni Fund",
          accountNumber: "1234 5678 9012",
          ifsc: "SBIN0001234",
        },
        sections: [],
      },
    });
  });

  it("accepts an empty page", () => {
    assert.deepEqual(parseGivingInput({}), { ok: true, value: { account: {}, sections: [] } });
  });

  it("rejects malformed account details", () => {
    assert.match(error({ account: { ifsc: "SBIN1234" } }), /IFSC/);
    assert.match(error({ account: { upiId: "not-a-upi-id" } }), /UPI/);
    assert.match(error({ account: { accountNumber: "12345<script>" } }), /Account number/);
    assert.match(error({ account: { accountNumber: 12345 } }), /must be text/);
    assert.match(error({ account: { holderName: "x".repeat(121) } }), /too long/);
    assert.match(error({ account: "1234" }), /Account details/);
    assert.match(error(null), /Invalid request/);
  });

  it("accepts a UPI ID", () => {
    const result = parseGivingInput({ account: { upiId: "iiitl.alumni@sbi" } });
    assert.ok(result.ok);
    assert.equal(result.value.account.upiId, "iiitl.alumni@sbi");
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
