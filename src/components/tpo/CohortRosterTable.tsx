"use client";

import { Trash2 } from "lucide-react";
import type { CohortStudentSummary } from "@/lib/types";

interface CohortRosterTableProps {
  pagedRoster: CohortStudentSummary[];
  totalFilteredCount: number;
  rosterPage: number;
  totalRosterPages: number;
  onDeleteStudent: (id: string) => void;
  onChangePage: (nextPage: number) => void;
}

/** Paginated institutional cohort roster table with at-risk indicators and record deletion. */
export function CohortRosterTable({
  pagedRoster,
  totalFilteredCount,
  rosterPage,
  totalRosterPages,
  onDeleteStudent,
  onChangePage,
}: CohortRosterTableProps) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
          Student Cohort Roster ({totalFilteredCount})
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--slate-6)] text-[var(--slate-11)]">
              <th className="py-2 pr-3 font-semibold">Name</th>
              <th className="py-2 pr-3 font-semibold">Branch</th>
              <th className="py-2 pr-3 font-semibold">CGPA</th>
              <th className="py-2 pr-3 font-semibold">Backlogs</th>
              <th className="py-2 pr-3 font-semibold">Readiness</th>
              <th className="py-2 pr-3 font-semibold">Ready Drives</th>
              <th className="py-2 pr-3 font-semibold">Top Skill Gaps</th>
              <th className="py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--slate-5)]">
            {pagedRoster.map((s) => (
              <tr key={s.id} className="transition-colors hover:bg-[var(--slate-3)]">
                <td className="py-2.5 pr-3 font-semibold text-[var(--slate-12)]">{s.name}</td>
                <td className="py-2.5 pr-3 text-[var(--slate-11)]">{s.branch}</td>
                <td className="font-mono-metric py-2.5 pr-3 tabular-nums text-[var(--slate-12)]">
                  {s.cgpa}
                </td>
                <td className="font-mono-metric py-2.5 pr-3 tabular-nums text-[var(--slate-12)]">
                  {s.activeBacklogs}
                </td>
                <td className="font-mono-metric py-2.5 pr-3 font-bold tabular-nums text-[var(--slate-12)]">
                  {s.readinessScore}/100 ({s.tier})
                </td>
                <td className="font-mono-metric py-2.5 pr-3 tabular-nums text-[var(--slate-12)]">
                  {s.eligibleReadyDrivesCount}
                </td>
                <td className="py-2.5 pr-3 text-[var(--slate-11)]">
                  {s.topGaps.join(", ") || "None"}
                </td>
                <td className="py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => onDeleteStudent(s.id)}
                    aria-label={`Remove ${s.name} from cohort`}
                    className="rounded p-1 text-[var(--slate-11)] hover:bg-[var(--red-3)] hover:text-[var(--red-11)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalRosterPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-xs text-[var(--slate-11)]">
          <span>
            Page {rosterPage} of {totalRosterPages} ({totalFilteredCount} students)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={rosterPage <= 1}
              onClick={() => onChangePage(rosterPage - 1)}
              className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={rosterPage >= totalRosterPages}
              onClick={() => onChangePage(rosterPage + 1)}
              className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
