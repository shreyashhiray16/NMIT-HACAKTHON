"use client";

import { Clock, Layers } from "lucide-react";
import { TrajectoryLineChart } from "@/components/Charts";
import type { RoadmapResult } from "@/lib/types";
import { ResourceBadges } from "./ResourceBadges";

interface WeeklySprintListProps {
  roadmap: RoadmapResult;
  trajectoryPoints: { label: string; score: number }[];
  completedTaskIds: string[];
  onToggleTask: (taskId: string) => void;
}

/** Displays the projected readiness chart alongside dependency-ordered weekly sprint cards. */
export function WeeklySprintList({
  roadmap,
  trajectoryPoints,
  completedTaskIds,
  onToggleTask,
}: WeeklySprintListProps) {
  return (
    <div role="tabpanel" id="panel-weekly" aria-labelledby="tab-weekly" className="space-y-4">
      <div className="surface-card rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
            Projected Weekly Readiness Trajectory
          </h2>
          <span className="text-xs text-[var(--slate-11)]">
            Hover or focus points for weekly milestone score
          </span>
        </div>
        <TrajectoryLineChart points={trajectoryPoints} />
      </div>

      <div className="space-y-4">
        {roadmap.weeks.map((week) => (
          <div key={week.weekNumber} className="surface-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--slate-6)] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono-metric flex h-7 w-8 items-center justify-center rounded-lg bg-[var(--indigo-9)] text-xs font-bold text-white">
                  W{week.weekNumber}
                </span>
                <h3 className="text-base font-bold text-[var(--slate-12)]">
                  Week {week.weekNumber} Sprint
                </h3>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono-metric inline-flex items-center gap-1 tabular-nums text-[var(--slate-11)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {week.totalHours} hrs
                </span>
                <span className="font-mono-metric rounded-full border border-[var(--jade-6)] bg-[var(--jade-3)] px-2.5 py-0.5 font-bold tabular-nums text-[var(--jade-11)]">
                  Est. {week.projectedScoreAfterWeek}/100
                </span>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {week.tasks.map((task) => {
                const done = completedTaskIds.includes(task.taskId);
                return (
                  <div
                    key={task.taskId}
                    className={`rounded-xl border p-4 transition-colors duration-150 ${
                      done
                        ? "border-[var(--jade-6)] bg-[var(--jade-3)]/40"
                        : "border-[var(--slate-6)] hover:border-[var(--slate-7)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => onToggleTask(task.taskId)}
                          className="mt-1 h-4 w-4 rounded accent-[var(--jade-9)]"
                        />
                        <div>
                          <div
                            className={`font-bold text-[var(--slate-12)] ${
                              done ? "line-through opacity-70" : ""
                            }`}
                          >
                            {task.skillName}{" "}
                            {task.partLabel && (
                              <span className="font-mono-metric ml-1 text-xs font-normal text-[var(--indigo-11)]">
                                ({task.partLabel})
                              </span>
                            )}
                          </div>
                          <div className="font-mono-metric mt-0.5 flex flex-wrap items-center gap-2 text-[11px] tabular-nums text-[var(--slate-11)]">
                            <span>{task.hoursAllocated}h</span>
                            <span>•</span>
                            <span>ROI {task.roiScore}</span>
                            <span>•</span>
                            <span className="font-bold text-[var(--jade-11)]">
                              +{task.potentialScoreGain} pts
                            </span>
                          </div>
                        </div>
                      </label>

                      <span
                        className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-bold ${
                          task.actionType === "verify_with_project"
                            ? "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]"
                            : "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
                        }`}
                      >
                        {task.actionType === "verify_with_project"
                          ? "Prove in Project"
                          : "Learn & Build"}
                      </span>
                    </div>

                    {task.prerequisites.length > 0 && (
                      <div className="mt-2 flex items-center gap-1 text-[11px] text-[var(--slate-11)]">
                        <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Requires: {task.prerequisites.join(", ")}</span>
                      </div>
                    )}

                    <p className="mt-2 text-xs leading-relaxed text-[var(--slate-12)]">
                      <strong>Deliverable:</strong> {task.deliverable}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <ResourceBadges resources={task.resources} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
