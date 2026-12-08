"use client";

import { Clock, Compass, ListChecks, Target } from "lucide-react";
import Link from "next/link";
import type { RoadmapDay } from "@/lib/types";
import { ROADMAP_PHASE_STYLES } from "@/lib/ui/badges";
import { ResourceBadges } from "./ResourceBadges";

interface FifteenDayPlanGridProps {
  days: RoadmapDay[];
  completedTaskIds: string[];
  completedDaysCount: number;
  onToggleDay: (dayTaskId: string) => void;
}

/** Interactive 15-day execution grid breaking skill builds and mock prep into daily deliverables. */
export function FifteenDayPlanGrid({
  days,
  completedTaskIds,
  completedDaysCount,
  onToggleDay,
}: FifteenDayPlanGridProps) {
  return (
    <div role="tabpanel" id="panel-fifteen-day" aria-labelledby="tab-fifteen-day" className="space-y-4">
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="text-base font-bold text-[var(--slate-12)]">
            15-Day Day-by-Day Execution &amp; Implementation Plan
          </h2>
          <p className="mt-0.5 text-xs text-[var(--slate-11)]">
            Days 1–12 tackle prerequisite-ordered skill builds using docs + YouTube guides; Days 13–15 cover capstone integration, resume evidence upgrades, and mock interviews.
          </p>
        </div>
        <span className="font-mono-metric rounded-full border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--indigo-11)]">
          {completedDaysCount} / {days.length} Days Done
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {days.map((day) => {
          const dayTaskId = `day-${day.dayNumber}`;
          const dayDone = completedTaskIds.includes(dayTaskId);
          return (
            <div
              key={day.dayNumber}
              className={`surface-card flex flex-col justify-between rounded-2xl border p-5 transition-colors duration-150 ${
                dayDone
                  ? "border-[var(--jade-6)] bg-[var(--jade-3)]/40"
                  : "border-[var(--slate-6)] hover:border-[var(--slate-7)]"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={dayDone}
                      onChange={() => onToggleDay(dayTaskId)}
                      className="mt-1 h-4 w-4 rounded accent-[var(--jade-9)]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-metric inline-flex items-center rounded-md bg-[var(--indigo-9)] px-2 py-0.5 text-[11px] font-bold text-white">
                          DAY {day.dayNumber}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            ROADMAP_PHASE_STYLES[day.phase]
                          }`}
                        >
                          {day.phase}
                        </span>
                      </div>
                      <h3
                        className={`mt-2 text-sm font-bold text-[var(--slate-12)] ${
                          dayDone ? "line-through opacity-70" : ""
                        }`}
                      >
                        {day.title}
                      </h3>
                    </div>
                  </label>
                  <span className="font-mono-metric inline-flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-[var(--slate-11)]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {day.estimatedHours}h
                  </span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--slate-11)]">
                    <ListChecks className="h-3.5 w-3.5 text-[var(--indigo-11)]" aria-hidden="true" />
                    <span>What to Implement</span>
                  </div>
                  <ul className="space-y-1.5 pl-1 text-xs leading-relaxed text-[var(--slate-12)]">
                    {day.actionSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono-metric mt-0.5 text-[10px] font-bold text-[var(--indigo-11)]">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 rounded-xl border border-[var(--slate-6)] bg-[var(--slate-2)] p-2.5 text-xs text-[var(--slate-12)]">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--jade-11)]">
                    <Target className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Day Output</span>
                  </div>
                  <p className="mt-1 leading-snug">{day.implementationGoal}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 pt-2">
                {day.resources.length > 0 ? (
                  <ResourceBadges resources={day.resources} />
                ) : (
                  <Link
                    href={day.dayNumber === 14 ? "/student" : "/interview"}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--indigo-11)] hover:opacity-85"
                  >
                    <Compass className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      {day.dayNumber === 14 ? "Open Student Workspace" : "Open Mock Interview Coach"}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
