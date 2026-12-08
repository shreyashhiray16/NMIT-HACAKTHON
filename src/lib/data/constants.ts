export const BRANCH_OPTIONS = ["CSE", "ISE", "AI&DS", "ECE", "MECH"] as const;
export type BranchOption = (typeof BRANCH_OPTIONS)[number];
