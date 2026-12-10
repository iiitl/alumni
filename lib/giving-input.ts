/**
 * What admins can put on the public Give Back page (/giving): free-text
 * sections shown below the bank details. The bank details themselves are
 * fixed, in lib/alumni-fund.ts.
 *
 * Kept free of database imports so the checks can be unit-tested.
 */

export const MAX_SECTIONS = 20;
export const MAX_SECTION_TITLE = 120;
export const MAX_SECTION_BODY = 5000;

export type GivingSection = { title: string; body: string };
export type GivingContent = { sections: GivingSection[] };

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
 * Checks what the admin editor sends and returns it cleaned up: text trimmed
 * and empty sections dropped.
 */
export function parseGivingInput(input: unknown): GivingInputResult {
  if (!isRecord(input)) return fail("Invalid request body.");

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

  return { ok: true, value: { sections } };
}
