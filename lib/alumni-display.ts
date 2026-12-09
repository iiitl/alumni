import type { PublicAlumnus } from "@/lib/alumni";

/** "Aarav Kumar Mehta" → "AM". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const picked = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return picked.map((part) => part[0]).join("").toUpperCase();
}

/** Graduation year and course, e.g. "’21 IT" for a B.Tech, "’19 MBA" otherwise. */
export function cohortLabel(alumnus: PublicAlumnus): string {
  const year = alumnus.batch ? `’${String(alumnus.batch).slice(-2)}` : null;
  return [year, alumnus.branch ?? alumnus.degree].filter(Boolean).join(" ");
}

/** "Software Engineer @ Google", or whichever half is known. */
export function currentPosition(alumnus: PublicAlumnus): string | null {
  if (alumnus.role && alumnus.company) {
    return `${alumnus.role} @ ${alumnus.company}`;
  }
  return alumnus.role ?? alumnus.company;
}
