/**
 * Donation reports: a donor who has sent money to the alumni fund's bank
 * account tells us about it on the Give Back page, and an admin confirms it
 * once the money shows in the account.
 *
 * The site never sees the bank account, so a report is only the donor's word
 * until an admin confirms it. Nothing sent before that may say the money was
 * received.
 *
 * Kept free of database imports so the checks can be unit-tested.
 */

export const DONATION_STATUSES = ["pending", "confirmed", "not_found"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export const DONATION_STATUS_LABELS: Record<DonationStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  not_found: "Not found",
};

/** Currencies a donor can report; INR first, then the ones alumni abroad use most. */
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "CAD", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const MAX_NAME = 100;
export const MAX_BATCH = 60;
export const MAX_NOTE = 1000;
/** ₹100 crore: well above any real gift, low enough to catch a slipped key. */
export const MAX_AMOUNT = 1_000_000_000;
/** The institute was founded in 2015, so no gift to its fund is older. */
export const EARLIEST_TRANSFER_DATE = "2015-01-01";

export type DonationReportInput = {
  name: string;
  email: string;
  phone?: string;
  amount: number;
  currency: Currency;
  /** The day the donor sent the money, as YYYY-MM-DD. */
  transferDate: string;
  /** UTR, UPI reference or the bank's reference for a transfer from abroad. */
  reference: string;
  batch?: string;
  note?: string;
};

export type DonationReportResult =
  | { ok: true; value: DonationReportInput }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(error: string): DonationReportResult {
  return { ok: false, error };
}

/** Text on one line, with runs of whitespace (and control characters) made one space. */
function oneLine(value: string): string {
  return value.replace(/[\s\u0000-\u001F\u007F]+/g, " ").trim();
}

/** Today's date in India, as YYYY-MM-DD. */
export function todayInIndia(now: Date): string {
  return new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Checks what the Give Back page's form sends and returns it cleaned up:
 * text trimmed, the reference in capitals without spaces, the amount rounded
 * to paise. `now` is the current time, passed in so tests can fix it.
 */
export function parseDonationReport(input: unknown, now: Date): DonationReportResult {
  if (!isRecord(input)) return fail("Invalid request body.");

  const text = (key: string): string | null => {
    const raw = input[key];
    if (raw === undefined || raw === null) return "";
    return typeof raw === "string" ? raw : null;
  };

  const name = text("name");
  if (name === null) return fail("Name must be text.");
  const cleanName = oneLine(name);
  if (!cleanName) return fail("Please enter your name.");
  if (cleanName.length > MAX_NAME) return fail(`Name is too long (at most ${MAX_NAME} characters).`);

  const email = text("email");
  if (email === null) return fail("Email must be text.");
  const cleanEmail = email.normalize("NFKC").trim().toLowerCase();
  if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return fail("Please enter a valid email address.");
  }

  const phone = text("phone");
  if (phone === null) return fail("Phone must be text.");
  const cleanPhone = oneLine(phone);
  if (cleanPhone && !/^\+?[0-9][0-9 ()-]{6,19}$/.test(cleanPhone)) {
    return fail("Phone number may contain only digits, spaces, brackets, hyphens and a leading +.");
  }

  const rawAmount = input.amount;
  const amount =
    typeof rawAmount === "number"
      ? rawAmount
      : typeof rawAmount === "string" && rawAmount.trim()
        ? Number(rawAmount.replace(/,/g, "").trim())
        : NaN;
  if (!Number.isFinite(amount) || amount <= 0) return fail("Please enter the amount you sent.");
  if (amount > MAX_AMOUNT) return fail("The amount looks too large. Please check it.");
  const cleanAmount = Math.round(amount * 100) / 100;
  if (cleanAmount <= 0) return fail("Please enter the amount you sent.");

  const currency = input.currency ?? "INR";
  if (typeof currency !== "string" || !(CURRENCIES as readonly string[]).includes(currency)) {
    return fail("Please choose a currency from the list.");
  }

  const transferDate = text("transferDate");
  if (transferDate === null || !isRealDate(transferDate.trim())) {
    return fail("Please enter the date you sent the money.");
  }
  const cleanDate = transferDate.trim();
  if (cleanDate < EARLIEST_TRANSFER_DATE) return fail("The date looks too early. Please check it.");
  // A day of slack: the donor may be in a time zone ahead of India.
  const tomorrow = todayInIndia(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  if (cleanDate > tomorrow) return fail("The date can't be in the future.");

  const reference = text("reference");
  if (reference === null) return fail("Reference must be text.");
  const cleanReference = reference.replace(/\s+/g, "").toUpperCase();
  if (!cleanReference) return fail("Please enter the transaction reference (UTR or UPI reference).");
  if (!/^[A-Z0-9/-]{6,40}$/.test(cleanReference)) {
    return fail(
      "The reference should be 6 to 40 letters and digits, like the UTR or UPI reference your bank shows."
    );
  }

  const batch = text("batch");
  if (batch === null) return fail("Batch must be text.");
  const cleanBatch = oneLine(batch);
  if (cleanBatch.length > MAX_BATCH) return fail(`Batch is too long (at most ${MAX_BATCH} characters).`);

  const note = text("note");
  if (note === null) return fail("Note must be text.");
  const cleanNote = note.replace(/\r\n?/g, "\n").trim();
  if (cleanNote.length > MAX_NOTE) return fail(`Note is too long (at most ${MAX_NOTE} characters).`);

  return {
    ok: true,
    value: {
      name: cleanName,
      email: cleanEmail,
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      amount: cleanAmount,
      currency: currency as Currency,
      transferDate: cleanDate,
      reference: cleanReference,
      ...(cleanBatch ? { batch: cleanBatch } : {}),
      ...(cleanNote ? { note: cleanNote } : {}),
    },
  };
}

/** An amount as donors and admins read it: ₹1,50,000 or USD 1,200.50. */
export function formatAmount(amount: number, currency: string): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const number = amount.toLocaleString(locale, {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return currency === "INR" ? `₹${number}` : `${currency} ${number}`;
}

/** A YYYY-MM-DD date as "10 December 2026". */
export function formatTransferDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

type ReportForEmail = Pick<
  DonationReportInput,
  "amount" | "currency" | "transferDate" | "reference"
>;

type Email = { subject: string; text: string };

function transferLines(report: ReportForEmail): string {
  return [
    `Amount: ${formatAmount(report.amount, report.currency)}`,
    `Date sent: ${formatTransferDate(report.transferDate)}`,
    `Reference: ${report.reference}`,
  ].join("\n");
}

/**
 * To the donor, straight after they report a transfer. It must not say the
 * money arrived: nobody has checked yet. It repeats none of the free text
 * they typed, so the form can't be used to send other people a message.
 */
export function reportReceivedEmail(report: ReportForEmail): Email {
  return {
    subject: "We've got your donation details – IIIT Lucknow Alumni",
    text: [
      "Hello,",
      "",
      "Thank you for supporting IIIT Lucknow. We've noted the transfer you told us about:",
      "",
      transferLines(report),
      "",
      "We'll email you again once it shows in the Alumni Fund account. You don't need to do anything else.",
      "",
      "If you didn't fill in the form on the IIIT Lucknow Alumni website, you can ignore this email.",
      "",
      "IIIT Lucknow Alumni Network",
    ].join("\n"),
  };
}

/** To the donor once an admin has found the money in the account. */
export function donationConfirmedEmail(report: ReportForEmail): Email {
  return {
    subject: "Your donation to IIIT Lucknow has been received",
    text: [
      "Hello,",
      "",
      "Your donation has reached the Alumni Fund account of IIIT Lucknow. Thank you!",
      "",
      transferLines(report),
      "",
      "This email is an acknowledgement from the IIIT Lucknow Alumni website. It is not an official or tax receipt from the institute.",
      "",
      "IIIT Lucknow Alumni Network",
    ].join("\n"),
  };
}

/** To the owner and admins, so someone checks the transfer against the bank statement. */
export function donationReportedAdminEmail(
  report: DonationReportInput,
  reviewUrl: string
): Email {
  const lines = [
    `${report.name} <${report.email}> says they sent a donation to the alumni fund.`,
    "",
    transferLines(report),
    ...(report.phone ? [`Phone: ${report.phone}`] : []),
    ...(report.batch ? [`Batch: ${report.batch}`] : []),
    ...(report.note ? ["", "Note:", report.note] : []),
    "",
    "Please check it against the account statement, then mark it confirmed or not found:",
    reviewUrl,
  ];
  return {
    subject: `[IIITL Alumni · Donation reported] ${formatAmount(report.amount, report.currency)} from ${report.name}`,
    text: lines.join("\n"),
  };
}
