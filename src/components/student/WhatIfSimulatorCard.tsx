"use client";

import { ArrowRight, Zap } from "lucide-react";
import Link from "next/link";
import type { ReadinessResult } from "@/lib/types";

interface WhatIfSimulatorCardProps {
  gaps: ReadinessResult["highImpactGaps"];
  simulatedSkillIds: string[];
  onToggleSkill: (skillId: string) => void;
  onApplySimulated: () => void;
}

/** Interactive What-If gap toggle card showing live readiness score impact per skill. */
export function WhatIfSimulatorCard({
  gaps,
  simulatedSkillIds,
  onToggleSkill,
  onApplySimulated,
}: WhatIfSimulatorCardProps) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[var(--amber-9)]" aria-hidden="true" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
            Interactive What-If Skill Simulator &amp; High-ROI Gaps
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {simulatedSkillIds.length > 0 && (
            <button
              type="button"
              onClick={onApplySimulated}
              className="radix-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold"
            >
              Apply {simulatedSkillIds.length} to Profile
            </button>
          )}
          <Link
            href="/roadmap"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--indigo-11)] hover:underline"
          >
            <span>Generate Adaptive Sprint Plan</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <p className="mt-1 text-xs text-[var(--slate-11)]">
        Toggle skills below to preview live score gains when verified through projects:
      </p>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {gaps.slice(0, 6).map((gap) => {
          const checked = simulatedSkillIds.includes(gap.skillId);
          return (
            <label
              key={gap.skillId}
              className={`flex items-center justify-between rounded-xl border p-3 text-sm transition-colors duration-150 ${
                checked
                  ? "border-[var(--indigo-7)] bg-[var(--indigo-3)]"
                  : "border-[var(--slate-6)] hover:border-[var(--slate-7)] hover:bg-[var(--slate-3)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleSkill(gap.skillId)}
                  className="h-4 w-4 rounded accent-[var(--indigo-9)]"
                />
                <div>
                  <div className="font-semibold text-[var(--slate-12)]">{gap.skillName}</div>
                  <div className="font-mono-metric text-[11px] text-[var(--slate-11)]">
                    {gap.currentMatch === 0.5 ? "Listed only" : "Missing"} • ~{gap.estimatedHours}h
                  </div>
                </div>
              </div>
              <span className="font-mono-metric rounded border border-[var(--amber-6)] bg-[var(--amber-3)] px-2 py-0.5 text-xs font-bold tabular-nums text-[var(--amber-11)]">
                +{gap.potentialScoreGain} pts
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
