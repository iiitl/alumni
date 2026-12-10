import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  donationConfirmedEmail,
  donationReportedAdminEmail,
  formatAmount,
  formatTransferDate,
  parseDonationReport,
  reportReceivedEmail,
  todayInIndia,
} from "@/lib/donation-report";

/** 11 Dec 2026, 10:00 in India. */
const NOW = new Date("2026-12-11T04:30:00Z");

const valid = {
  name: "  Asha   Verma ",
  email: " Asha@Example.COM ",
  amount: "25,000",
  currency: "INR",
  transferDate: "2026-12-10",
  reference: " sbin 1234 5678 9012 ",
};

function error(input: unknown): string {
  const result = parseDonationReport(input, NOW);
  assert.equal(result.ok, false);
  return result.ok ? "" : result.error;
}

describe("parseDonationReport", () => {
  it("cleans up a valid report and leaves out empty optional fields", () => {
    assert.deepEqual(parseDonationReport({ ...valid, phone: " ", batch: "", note: "  " }, NOW), {
      ok: true,
      value: {
        name: "Asha Verma",
        email: "asha@example.com",
        amount: 25000,
        currency: "INR",
        transferDate: "2026-12-10",
        reference: "SBIN123456789012",
      },
    });
  });

  it("keeps the optional fields when given", () => {
    const result = parseDonationReport(
      { ...valid, phone: "+91 98765 43210", batch: " B.Tech IT 2023 ", note: "For scholarships.\r\nThanks" },
      NOW
    );
    assert.ok(result.ok);
    assert.equal(result.value.phone, "+91 98765 43210");
    assert.equal(result.value.batch, "B.Tech IT 2023");
    assert.equal(result.value.note, "For scholarships.\nThanks");
  });

  it("defaults to rupees and rounds the amount to paise", () => {
    const result = parseDonationReport({ ...valid, currency: undefined, amount: 100.005 }, NOW);
    assert.ok(result.ok);
    assert.equal(result.value.currency, "INR");
    assert.equal(result.value.amount, 100.01);
  });

  it("rejects missing or malformed fields", () => {
    assert.match(error(null), /Invalid request/);
    assert.match(error({ ...valid, name: "   " }), /your name/);
    assert.match(error({ ...valid, name: "x".repeat(101) }), /Name is too long/);
    assert.match(error({ ...valid, email: "asha.example.com" }), /valid email/);
    assert.match(error({ ...valid, amount: "0" }), /amount/);
    assert.match(error({ ...valid, amount: "abc" }), /amount/);
    assert.match(error({ ...valid, amount: 0.001 }), /amount/);
    assert.match(error({ ...valid, amount: 2_000_000_000 }), /too large/);
    assert.match(error({ ...valid, currency: "BTC" }), /currency/);
    assert.match(error({ ...valid, reference: "" }), /transaction reference/);
    assert.match(error({ ...valid, reference: "12345" }), /6 to 40/);
    assert.match(error({ ...valid, reference: "UTR<script>" }), /6 to 40/);
    assert.match(error({ ...valid, phone: "call me" }), /Phone/);
    assert.match(error({ ...valid, batch: "x".repeat(61) }), /Batch is too long/);
    assert.match(error({ ...valid, note: "x".repeat(1001) }), /Note is too long/);
    assert.match(error({ ...valid, note: 5 }), /Note must be text/);
  });

  it("accepts dates from 2015 up to tomorrow in India, and only real ones", () => {
    assert.ok(parseDonationReport({ ...valid, transferDate: "2015-01-01" }, NOW).ok);
    assert.ok(parseDonationReport({ ...valid, transferDate: "2026-12-12" }, NOW).ok);
    assert.match(error({ ...valid, transferDate: "2026-12-13" }), /future/);
    assert.match(error({ ...valid, transferDate: "2014-12-31" }), /too early/);
    assert.match(error({ ...valid, transferDate: "2026-02-30" }), /date you sent/);
    assert.match(error({ ...valid, transferDate: "10/12/2026" }), /date you sent/);
  });
});

describe("todayInIndia", () => {
  it("is already the next day in India after 18:30 UTC", () => {
    assert.equal(todayInIndia(new Date("2026-12-10T18:29:00Z")), "2026-12-10");
    assert.equal(todayInIndia(new Date("2026-12-10T18:30:00Z")), "2026-12-11");
  });
});

describe("formatting", () => {
  it("writes rupees in the Indian style and other currencies by code", () => {
    assert.equal(formatAmount(150000, "INR"), "₹1,50,000");
    assert.equal(formatAmount(1200.5, "USD"), "USD 1,200.50");
  });

  it("writes the date in words", () => {
    assert.equal(formatTransferDate("2026-12-10"), "10 December 2026");
  });
});

describe("emails", () => {
  const report = {
    name: "Asha Verma",
    email: "asha@example.com",
    amount: 25000,
    currency: "INR" as const,
    transferDate: "2026-12-10",
    reference: "SBIN123456789012",
    note: "Visit http://spam.example",
  };

  it("doesn't tell the donor the money arrived before anyone has checked", () => {
    const { text } = reportReceivedEmail(report);
    assert.match(text, /₹25,000/);
    assert.match(text, /SBIN123456789012/);
    assert.match(text, /once it shows in the Alumni Fund account/);
    assert.doesNotMatch(text, /has been received|has reached/);
  });

  it("repeats nothing the donor typed freely in the email it sends them", () => {
    const sent = reportReceivedEmail(report).text + donationConfirmedEmail(report).text;
    assert.doesNotMatch(sent, /Asha|spam\.example/);
  });

  it("says the confirmation is not a tax receipt", () => {
    assert.match(donationConfirmedEmail(report).text, /not an official or tax receipt/);
  });

  it("gives admins everything they need to find the transfer", () => {
    const { subject, text } = donationReportedAdminEmail(report, "https://alumni.example/admin/donations");
    assert.equal(subject, "[IIITL Alumni · Donation reported] ₹25,000 from Asha Verma");
    assert.match(text, /asha@example\.com/);
    assert.match(text, /10 December 2026/);
    assert.match(text, /SBIN123456789012/);
    assert.match(text, /https:\/\/alumni\.example\/admin\/donations/);
  });
});
