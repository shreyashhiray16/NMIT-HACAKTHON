"use client";

import type { StudentDriveMatch } from "@/lib/types";
import { DRIVE_STATUS_STYLES } from "@/lib/ui/badges";

/** Renders campus placement drive eligibility status and bridge-skill hints for a student. */
export function DriveMatchListCard({ driveMatches }: { driveMatches: StudentDriveMatch[] }) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
        Matched Campus Placement Drives
      </h3>
      <div className="mt-3 divide-y divide-[var(--slate-6)]">
        {driveMatches.map((m) => (
          <div
            key={m.driveId}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-[var(--slate-3)]"
          >
            <div>
              <div className="font-bold text-[var(--slate-12)]">
                {m.companyName} — {m.roleTitle}
              </div>
              <div className="font-mono-metric text-xs tabular-nums text-[var(--slate-11)]">
                {m.packageLpa} LPA • Role Readiness {m.studentReadiness}/{m.requiredReadiness}
              </div>
              {m.ineligibleReasons.length > 0 && (
                <div className="mt-1 text-xs font-medium text-[var(--red-11)]">
                  Gate: {m.ineligibleReasons.join("; ")}
                </div>
              )}
              {m.status === "NEAR_READY" && m.bridgeSkills.length > 0 && (
                <div className="mt-1 text-xs font-medium text-[var(--indigo-11)]">
                  Bridge with: {m.bridgeSkills.map((b) => b.skillName).join(", ")}
                </div>
              )}
            </div>
            <span
              className={`font-mono-metric shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold ${
                DRIVE_STATUS_STYLES[m.status]
              }`}
            >
              {m.status.replace("_", " ")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
