/**
 * What admins can put on the public Give Back page (/giving): bank account
 * details and free-text sections. The page shows only what they fill in.
 *
 * Kept free of database imports so the checks can be unit-tested.
 */

export const ACCOUNT_FIELDS = [
  "holderName",
  "bankName",
  "accountNumber",
  "ifsc",
  "branch",
  "upiId",
] as const;
export type AccountField = (typeof ACCOUNT_FIELDS)[number];

export const ACCOUNT_LABELS: Record<AccountField, string> = {
  holderName: "Account name",
  bankName: "Bank",
  accountNumber: "Account number",
  ifsc: "IFSC code",
  branch: "Branch",
  upiId: "UPI ID",
};

const ACCOUNT_MAX_LENGTH: Record<AccountField, number> = {
  holderName: 120,
  bankName: 120,
  accountNumber: 34,
  ifsc: 11,
  branch: 160,
  upiId: 100,
};

export const MAX_SECTIONS = 20;
export const MAX_SECTION_TITLE = 120;
export const MAX_SECTION_BODY = 5000;

export type GivingAccount = Partial<Record<AccountField, string>>;
export type GivingSection = { title: string; body: string };
export type GivingContent = { account: GivingAccount; sections: GivingSection[] };

export type GivingInputResult =
  | { ok: true; value: GivingContent }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(error: string): GivingInputResult {
  return { ok: false, error };
}

/**
 * Checks what the admin editor sends and returns it cleaned up: text trimmed,
 * empty fields and empty sections dropped, the IFSC code in capitals.
 */
export function parseGivingInput(input: unknown): GivingInputResult {
  if (!isRecord(input)) return fail("Invalid request body.");

  const accountIn = input.account ?? {};
  if (!isRecord(accountIn)) return fail("Account details are invalid.");
  const account: GivingAccount = {};
  for (const field of ACCOUNT_FIELDS) {
    const raw = accountIn[field];
    if (raw === undefined || raw === null) continue;
    if (typeof raw !== "string") return fail(`${ACCOUNT_LABELS[field]} must be text.`);
    const value = raw.trim().replace(/\s+/g, " ");
    if (!value) continue;
    if (value.length > ACCOUNT_MAX_LENGTH[field]) {
      return fail(
        `${ACCOUNT_LABELS[field]} is too long (at most ${ACCOUNT_MAX_LENGTH[field]} characters).`
      );
    }
    account[field] = value;
  }
  if (account.accountNumber && !/^[A-Za-z0-9 -]+$/.test(account.accountNumber)) {
    return fail("Account number may contain only letters, digits, spaces and hyphens.");
  }
  if (account.ifsc) {
    account.ifsc = account.ifsc.toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(account.ifsc)) {
      return fail("IFSC code must be 11 characters, like SBIN0001234.");
    }
  }
  if (account.upiId && !/^[\w.-]{2,}@[A-Za-z][A-Za-z0-9.-]*$/.test(account.upiId)) {
    return fail("UPI ID must look like name@bank.");
  }

  const sectionsIn = input.sections ?? [];
  if (!Array.isArray(sectionsIn)) return fail("Sections are invalid.");
  const sections: GivingSection[] = [];
  for (const [index, section] of sectionsIn.entries()) {
    const label = `Section ${index + 1}`;
    if (!isRecord(section)) return fail(`${label} is invalid.`);
    const { title: rawTitle = "", body: rawBody = "" } = section;
    if (typeof rawTitle !== "string" || typeof rawBody !== "string") {
      return fail(`${label} is invalid.`);
    }
    const title = rawTitle.trim().replace(/\s+/g, " ");
    const body = rawBody.replace(/\r\n?/g, "\n").trim();
    if (!title && !body) continue; // a blank section left in the editor
    if (!title) return fail(`${label} needs a heading.`);
    if (title.length > MAX_SECTION_TITLE) {
      return fail(`${label}: the heading is too long (at most ${MAX_SECTION_TITLE} characters).`);
    }
    if (body.length > MAX_SECTION_BODY) {
      return fail(`${label}: the text is too long (at most ${MAX_SECTION_BODY} characters).`);
    }
    sections.push({ title, body });
  }
  if (sections.length > MAX_SECTIONS) {
    return fail(`The page can have at most ${MAX_SECTIONS} sections.`);
  }

  return { ok: true, value: { account, sections } };
}
