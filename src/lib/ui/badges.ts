import type { DriveMatchStatus, RoadmapDayPhase } from "../types";

export const DRIVE_STATUS_STYLES: Record<DriveMatchStatus, string> = {
  READY: "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]",
  NEAR_READY: "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]",
  UPSKILL_NEEDED: "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]",
  INELIGIBLE: "border-[var(--red-6)] bg-[var(--red-3)] text-[var(--red-11)]",
};

export const ROADMAP_PHASE_STYLES: Record<RoadmapDayPhase, string> = {
  "Foundation & Concepts": "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]",
  "Core Implementation": "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]",
  "Integration & Proof": "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]",
  "Mock & Polish": "border-[var(--slate-7)] bg-[var(--slate-3)] text-[var(--slate-12)]",
};

/** Neutralizes spreadsheet formula triggers before wrapping CSV cell values in quotes. */
export function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const csv = rows.map((row) => row.map(sanitizeCsvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
