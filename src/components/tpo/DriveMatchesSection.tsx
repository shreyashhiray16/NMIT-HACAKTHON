"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { PlacementDrive, StudentDriveMatch, TpoAnalyticsOverview } from "@/lib/types";
import { DRIVE_STATUS_STYLES } from "@/lib/ui/badges";

export interface DriveCandidateRow extends StudentDriveMatch {
  studentId: string;
  studentName: string;
  branch: string;
  cgpa: number;
  activeBacklogs: number;
}

interface DriveMatchesSectionProps {
  drives: TpoAnalyticsOverview["drives"];
  selectedDriveId: string;
  pagedCandidates: DriveCandidateRow[];
  totalFilteredCandidates: number;
  candidatePage: number;
  totalCandidatePages: number;
  onSelectDrive: (id: string) => void;
  onEditDrive: (drive: PlacementDrive) => void;
  onDeleteDrive: (id: string) => void;
  onChangePage: (nextPage: number) => void;
}

/** Interactive placement drive selector grid and paginated candidate eligibility matrix. */
export function DriveMatchesSection({
  drives,
  selectedDriveId,
  pagedCandidates,
  totalFilteredCandidates,
  candidatePage,
  totalCandidatePages,
  onSelectDrive,
  onEditDrive,
  onDeleteDrive,
  onChangePage,
}: DriveMatchesSectionProps) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
        Active Campus Drives — Select a Drive to Inspect Candidate Matches
      </h2>
      <div className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {drives.map((d) => {
          const active = d.id === selectedDriveId;
          return (
            <div
              key={d.id}
              className={`rounded-xl border p-3.5 transition-colors duration-150 ${
                active
                  ? "border-[var(--indigo-8)] bg-[var(--indigo-3)]"
                  : "border-[var(--slate-6)] hover:border-[var(--slate-7)] hover:bg-[var(--slate-3)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDrive(d.id)}
                  className="flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--slate-12)]">{d.companyName}</span>
                    <span className="font-mono-metric text-xs font-bold tabular-nums text-[var(--jade-11)]">
                      {d.packageLpa} LPA
                    </span>
                  </div>
                  <div className="text-xs text-[var(--slate-11)]">
                    {d.roleTitle} • {d.driveDate}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditDrive(d)}
                    aria-label={`Edit ${d.companyName}`}
                    className="rounded p-1 text-[var(--slate-11)] hover:bg-[var(--slate-4)] hover:text-[var(--slate-12)]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDrive(d.id)}
                    aria-label={`Delete ${d.companyName}`}
                    className="rounded p-1 text-[var(--slate-11)] hover:bg-[var(--red-3)] hover:text-[var(--red-11)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="font-mono-metric mt-2 flex flex-wrap gap-1.5 text-[11px] tabular-nums">
                <span className="rounded border border-[var(--jade-6)] bg-[var(--jade-3)] px-1.5 py-0.5 font-bold text-[var(--jade-11)]">
                  Ready: {d.readyCount}
                </span>
                <span className="rounded border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-1.5 py-0.5 font-bold text-[var(--indigo-11)]">
                  Near: {d.nearReadyCount}
                </span>
                <span className="rounded border border-[var(--slate-6)] bg-[var(--slate-3)] px-1.5 py-0.5 text-[var(--slate-11)]">
                  CGPA &ge; {d.minCgpa}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {pagedCandidates.length > 0 && (
        <>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--slate-6)] text-[var(--slate-11)]">
                  <th className="py-2 pr-3 font-semibold">Student</th>
                  <th className="py-2 pr-3 font-semibold">Branch</th>
                  <th className="py-2 pr-3 font-semibold">CGPA</th>
                  <th className="py-2 pr-3 font-semibold">Readiness</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold">Actionable Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--slate-5)]">
                {pagedCandidates.map((c) => (
                  <tr key={c.studentId} className="transition-colors hover:bg-[var(--slate-3)]">
                    <td className="py-2.5 pr-3 font-semibold text-[var(--slate-12)]">
                      {c.studentName}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--slate-11)]">{c.branch}</td>
                    <td className="font-mono-metric py-2.5 pr-3 tabular-nums text-[var(--slate-12)]">
                      {c.cgpa}
                    </td>
                    <td className="font-mono-metric py-2.5 pr-3 font-bold tabular-nums text-[var(--slate-12)]">
                      {c.studentReadiness}/{c.requiredReadiness}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`font-mono-metric rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          DRIVE_STATUS_STYLES[c.status]
                        }`}
                      >
                        {c.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-2.5 text-[var(--slate-11)]">
                      {c.ineligibleReasons.length > 0
                        ? c.ineligibleReasons.join("; ")
                        : c.bridgeSkills.length > 0 && c.status !== "READY"
                          ? `Upskill: ${c.bridgeSkills.map((b) => b.skillName).join(", ")}`
                          : "Shortlist ready"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalCandidatePages > 1 && (
            <div className="mt-3 flex items-center justify-between text-xs text-[var(--slate-11)]">
              <span>
                Page {candidatePage} of {totalCandidatePages} ({totalFilteredCandidates} matches)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={candidatePage <= 1}
                  onClick={() => onChangePage(candidatePage - 1)}
                  className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={candidatePage >= totalCandidatePages}
                  onClick={() => onChangePage(candidatePage + 1)}
                  className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
