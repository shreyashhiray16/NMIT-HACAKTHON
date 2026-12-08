"use client";

import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Layers,
  ListChecks,
  Loader2,
  PlayCircle,
  Target,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TrajectoryLineChart } from "@/components/Charts";
import { useStudentContext } from "@/components/StudentContext";
import type { RoadmapDayPhase, RoadmapResult, SkillResource } from "@/lib/types";

const PHASE_BADGE_STYLES: Record<RoadmapDayPhase, string> = {
  "Foundation & Concepts": "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]",
  "Core Implementation": "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]",
  "Integration & Proof": "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]",
  "Mock & Polish": "border-[var(--slate-7)] bg-[var(--slate-3)] text-[var(--slate-12)]",
};

function ResourceBadges({ resources }: { resources: SkillResource[] }) {
  return (
    <>
      {resources.map((res) => {
        const isVideo = res.type === "video";
        return (
          <a
            key={res.url}
            href={res.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${
              isVideo
                ? "border-[var(--red-6)] bg-[var(--red-3)] text-[var(--red-11)]"
                : "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
            }`}
          >
            {isVideo ? (
              <PlayCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{res.title}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        );
      })}
    </>
  );
}

export default function AdaptiveRoadmapPage() {
  const {
    profile,
    weeklyHours,
    setWeeklyHours,
    completedTaskIds,
    toggleTaskCompletion,
    applySkillsToProfile,
  } = useStudentContext();

  const [roadmap, setRoadmap] = useState<RoadmapResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncedNotice, setSyncedNotice] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"weekly" | "fifteen_day">("fifteen_day");

  const fetchRoadmap = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          weeklyHours,
          completedTaskIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to compute roadmap for the current profile.");
        return;
      }
      setRoadmap(data.roadmap);
    } catch {
      setErrorMsg("Network error while generating adaptive roadmap.");
    } finally {
      setLoading(false);
    }
  }, [profile, weeklyHours, completedTaskIds]);

  useEffect(() => {
    void fetchRoadmap();
  }, [fetchRoadmap]);

  const allTaskIds = roadmap?.weeks.flatMap((w) => w.tasks.map((t) => t.taskId)) ?? [];
  const completedCount = allTaskIds.filter((id) => completedTaskIds.includes(id)).length;
  const fifteenDayIds = roadmap?.fifteenDayPlan.map((d) => `day-${d.dayNumber}`) ?? [];
  const completedDaysCount = fifteenDayIds.filter((id) => completedTaskIds.includes(id)).length;
  const completionPct =
    viewMode === "fifteen_day"
      ? fifteenDayIds.length > 0
        ? Math.round((completedDaysCount / fifteenDayIds.length) * 100)
        : 0
      : allTaskIds.length > 0
        ? Math.round((completedCount / allTaskIds.length) * 100)
        : 100;

  const trajectoryPoints = roadmap
    ? [
        { label: "Now", score: roadmap.baselineScore },
        ...roadmap.weeks.map((w) => ({
          label: `Wk ${w.weekNumber}`,
          score: w.projectedScoreAfterWeek,
        })),
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--slate-12)] sm:text-3xl">
            Adaptive DAG &amp; ROI Study Roadmap
          </h1>
          <p className="text-sm text-[var(--slate-11)]">
            Dependency-ordered sprint plan for{" "}
            <strong className="text-[var(--slate-12)]">{profile.name}</strong> targeting{" "}
            <strong className="text-[var(--slate-12)]">
              {roadmap?.roleTitle ?? profile.targetRole}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {roadmap && roadmap.completedSkillIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                applySkillsToProfile(roadmap.completedSkillIds);
                setSyncedNotice(
                  `Synced ${roadmap.completedSkillIds.length} completed skill(s) to your Student Profile!`
                );
              }}
              className="radix-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
            >
              Sync {roadmap.completedSkillIds.length} Completed Skill(s) to Profile
            </button>
          )}
          <Link
            href="/student"
            className="radix-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            Edit Profile / Resume
          </Link>
        </div>
      </div>

      {syncedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--jade-6)] bg-[var(--jade-3)] px-4 py-2.5 text-xs font-semibold text-[var(--jade-11)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{syncedNotice}</span>
        </div>
      )}

      <div className="surface-card grid gap-4 rounded-2xl p-5 md:grid-cols-4">
        <div className="md:col-span-2">
          <label
            htmlFor="weekly-budget-slider"
            className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--slate-11)]"
          >
            <span>Weekly Study Budget</span>
            <span className="font-mono-metric text-sm tabular-nums text-[var(--indigo-11)]">
              {weeklyHours} hrs / week
            </span>
          </label>
          <input
            id="weekly-budget-slider"
            type="range"
            min={4}
            max={30}
            step={2}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(Number.parseInt(e.target.value, 10))}
            className="mt-3 w-full accent-[var(--indigo-9)]"
          />
          <p className="mt-1.5 text-xs text-[var(--slate-11)]">
            Re-packs Kahn topological sprints dynamically while keeping prerequisites ordered.
          </p>
        </div>

        <div className="surface-subtle rounded-xl p-4">
          <div className="text-xs font-medium text-[var(--slate-11)]">Projected Readiness Lift</div>
          <div className="font-mono-metric mt-1 text-2xl font-bold tabular-nums text-[var(--slate-12)]">
            {roadmap
              ? `${roadmap.currentScoreWithCompleted} → ${roadmap.projectedFinalScore}`
              : "—"}
          </div>
          <div className="font-mono-metric text-xs font-semibold text-[var(--jade-11)]">
            {roadmap
              ? `${roadmap.totalHoursRequired}h across ${roadmap.totalWeeks} wk(s) (base ${roadmap.baselineScore})`
              : ""}
          </div>
        </div>

        <div className="surface-subtle rounded-xl p-4">
          <div className="text-xs font-medium text-[var(--slate-11)]">
            {viewMode === "fifteen_day" ? "15-Day Sprint Progress" : "Weekly Sprint Progress"}
          </div>
          <div className="font-mono-metric mt-1 text-2xl font-bold tabular-nums text-[var(--slate-12)]">
            {completionPct}%
            {viewMode === "fifteen_day" && (
              <span className="ml-2 text-xs font-medium text-[var(--slate-11)]">
                ({completedDaysCount}/15 days)
              </span>
            )}
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--slate-5)]">
            <div
              className="h-full rounded-full bg-[var(--jade-9)] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Roadmap planner mode"
        className="surface-card inline-flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "fifteen_day"}
          onClick={() => setViewMode("fifteen_day")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            viewMode === "fifteen_day"
              ? "bg-[var(--indigo-9)] text-white shadow-sm"
              : "text-[var(--slate-11)] hover:bg-[var(--slate-3)] hover:text-[var(--slate-12)]"
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          <span>15-Day Implementation Plan</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "weekly"}
          onClick={() => setViewMode("weekly")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            viewMode === "weekly"
              ? "bg-[var(--indigo-9)] text-white shadow-sm"
              : "text-[var(--slate-11)] hover:bg-[var(--slate-3)] hover:text-[var(--slate-12)]"
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Weekly DAG Sprints</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--red-6)] bg-[var(--red-3)] px-4 py-3 text-sm font-medium text-[var(--red-11)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchRoadmap()}
            className="rounded-lg border border-[var(--red-6)] bg-[var(--card-bg)] px-3 py-1 text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--indigo-9)]" aria-label="Generating roadmap" />
        </div>
      ) : roadmap && viewMode === "fifteen_day" ? (
        <div className="space-y-4">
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
              {completedDaysCount} / {roadmap.fifteenDayPlan.length} Days Done
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {roadmap.fifteenDayPlan.map((day) => {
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
                          onChange={() => toggleTaskCompletion(dayTaskId)}
                          className="mt-1 h-4 w-4 rounded accent-[var(--jade-9)]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-metric inline-flex items-center rounded-md bg-[var(--indigo-9)] px-2 py-0.5 text-[11px] font-bold text-white">
                              DAY {day.dayNumber}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                PHASE_BADGE_STYLES[day.phase]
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
      ) : roadmap && roadmap.weeks.length > 0 ? (
        <>
          <div className="surface-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
                Projected Weekly Readiness Trajectory
              </h2>
              <span className="text-xs text-[var(--slate-11)]">
                Hover points for weekly milestone score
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
                              onChange={() => toggleTaskCompletion(task.taskId)}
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
        </>
      ) : (
        <div className="rounded-2xl border border-[var(--jade-6)] bg-[var(--jade-3)] p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--jade-9)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[var(--slate-12)]">All Role Skills Verified</h2>
          <p className="mt-1 text-sm text-[var(--slate-11)]">
            Zero skill gaps detected for this role. Head to Mock Interview Coach to sharpen delivery.
          </p>
          <Link
            href="/interview"
            className="radix-btn-primary mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Practice Mock Interview</span>
          </Link>
        </div>
      )}
    </div>
  );
}
