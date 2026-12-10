import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { csvCell, toCsv } from "@/lib/csv";

describe("csvCell", () => {
  it("leaves plain values alone and empties missing ones", () => {
    assert.equal(csvCell("Asha"), "Asha");
    assert.equal(csvCell(25000), "25000");
    assert.equal(csvCell(-5), "-5");
    assert.equal(csvCell(null), "");
    assert.equal(csvCell(undefined), "");
  });

  it("quotes commas, quotes and line breaks", () => {
    assert.equal(csvCell("Verma, Asha"), '"Verma, Asha"');
    assert.equal(csvCell('She said "hi"'), '"She said ""hi"""');
    assert.equal(csvCell("line 1\nline 2"), '"line 1\nline 2"');
  });

  it("stops text from running as a spreadsheet formula", () => {
    assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
    assert.equal(csvCell("+91 98765 43210"), "'+91 98765 43210");
    assert.equal(csvCell("@sum"), "'@sum");
  });
});

describe("toCsv", () => {
  it("starts with a byte order mark and ends every line with CRLF", () => {
    assert.equal(toCsv([["a", 1], ["b", null]]), "﻿a,1\r\nb,\r\n");
  });
});
