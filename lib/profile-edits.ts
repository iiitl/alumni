/**
 * Profile fields a member can edit that LinkedIn also provides.
 *
 * For a claimed profile the newer source wins. The website stamps each of
 * these fields when the member changes it (`User.profileEditedAt`), and the
 * scraper replaces the member's value only when LinkedIn's value changed after
 * that stamp (see `upsert_alumni` in scraper/alumni_scraper/store.py).
 */
export const MEMBER_FIELDS = ["headline", "company", "city"] as const;
export type MemberField = (typeof MEMBER_FIELDS)[number];

const MAX_LENGTH: Record<MemberField, number> = { headline: 200, company: 120, city: 120 };

/**
 * The fields a profile save really changes, with their cleaned-up values.
 *
 * A field sent back with its current value is not an edit. Saving the form to
 * change something else must not count as a fresh edit of every field, or it
 * would outrank a newer value from LinkedIn.
 */
export function changedMemberFields(
  current: Partial<Record<MemberField, string | null | undefined>>,
  submitted: Record<string, unknown>
): Partial<Record<MemberField, string>> {
  const changed: Partial<Record<MemberField, string>> = {};
  for (const field of MEMBER_FIELDS) {
    const raw = submitted[field];
    if (typeof raw !== "string") continue;
    const value = raw.trim().slice(0, MAX_LENGTH[field]);
    if (value !== (current[field] ?? "")) changed[field] = value;
  }
  return changed;
}
