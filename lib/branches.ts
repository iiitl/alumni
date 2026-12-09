/** The branches someone can register under. The form offers these and the server accepts only these. */
export const BRANCHES = [
  { value: "CSE", label: "CSE (Computer Science)" },
  { value: "IT", label: "IT (Information Technology)" },
  { value: "ECE", label: "ECE (Electronics & Communication)" },
] as const;

export type Branch = (typeof BRANCHES)[number]["value"];

export function isBranch(value: string): value is Branch {
  return BRANCHES.some((branch) => branch.value === value);
}
