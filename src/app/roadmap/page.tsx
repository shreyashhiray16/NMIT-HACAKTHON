"use client";

import { AlertTriangle, CalendarDays, CheckCircle2, Compass, Layers, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FifteenDayPlanGrid } from "@/components/roadmap/FifteenDayPlanGrid";
import { WeeklySprintList } from "@/components/roadmap/WeeklySprintList";
import { useStudentContext } from "@/components/StudentContext";
import type { RoadmapResult } from "@/lib/types";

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
          id="tab-fifteen-day"
          type="button"
          role="tab"
          aria-selected={viewMode === "fifteen_day"}
          aria-controls="panel-fifteen-day"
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
          id="tab-weekly"
          type="button"
          role="tab"
          aria-selected={viewMode === "weekly"}
          aria-controls="panel-weekly"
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
        <FifteenDayPlanGrid
          days={roadmap.fifteenDayPlan}
          completedTaskIds={completedTaskIds}
          completedDaysCount={completedDaysCount}
          onToggleDay={toggleTaskCompletion}
        />
      ) : roadmap && roadmap.weeks.length > 0 ? (
        <WeeklySprintList
          roadmap={roadmap}
          trajectoryPoints={trajectoryPoints}
          completedTaskIds={completedTaskIds}
          onToggleTask={toggleTaskCompletion}
        />
      ) : (
        <div
          role="tabpanel"
          id="panel-weekly"
          aria-labelledby="tab-weekly"
          className="rounded-2xl border border-[var(--jade-6)] bg-[var(--jade-3)] p-8 text-center"
        >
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
