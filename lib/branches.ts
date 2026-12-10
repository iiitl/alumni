/** The branches supported across registration and the alumni directory. */
export const BRANCHES = [
  { value: "CSE", label: "CSE (Computer Science)" },
  { value: "IT", label: "IT (Information Technology)" },
  { value: "CSAI", label: "CSAI (CS & Artificial Intelligence)" },
  { value: "CSB", label: "CSB (CS & Business)" },
  { value: "ECE", label: "ECE (Electronics & Communication)" },
] as const;

export type Branch = (typeof BRANCHES)[number]["value"];

export function isBranch(value: string): value is Branch {
  return BRANCHES.some((branch) => branch.value === value);
}
