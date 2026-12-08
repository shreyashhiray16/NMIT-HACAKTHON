"use client";

import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  FileUp,
  Loader2,
  Printer,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { HorizontalBarList, ReadinessGauge } from "@/components/Charts";
import { useStudentContext } from "@/components/StudentContext";
import { BRANCH_OPTIONS } from "@/lib/data/constants";
import { ROLE_LIST } from "@/lib/data/roles";
import { simulateWhatIfScore } from "@/lib/engine/readinessScorer";
import type { RoleId, StudentDriveMatch } from "@/lib/types";

export default function StudentWorkspacePage() {
  const {
    profile,
    setProfile,
    readiness,
    setReadiness,
    driveMatches,
    setDriveMatches,
    applySkillsToProfile,
    loadPreset,
  } = useStudentContext();

  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simulatedSkillIds, setSimulatedSkillIds] = useState<string[]>([]);
  const [presetSeq, setPresetSeq] = useState(0);
  const errorBannerRef = useRef<HTMLDivElement>(null);

  const handleLoadPreset = (presetKey: "sde_competitive" | "fullstack_developing" | "data_intervention") => {
    loadPreset(presetKey);
    setPresetSeq((n) => n + 1);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => errorBannerRef.current?.focus(), 20);
  };

  const runAnalysis = async (saveToCohort = false) => {
    setAnalyzing(true);
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, saveToCohort }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || "Analysis failed. Please check your profile inputs.");
        return;
      }
      setReadiness(data.readiness);
      setDriveMatches(data.driveMatches ?? []);
      setSimulatedSkillIds([]);
      if (saveToCohort) {
        setSavedNotice("Saved to SQLite cohort! Visible immediately in TPO Command Center.");
      }
    } catch {
      showError("Network error while analyzing profile.");
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    void runAnalysis(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, profile.targetRole, presetSeq]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-resume", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || "Failed to parse uploaded resume.");
        return;
      }
      setProfile((prev) => ({
        ...prev,
        resumeText: data.text,
        cgpa: data.signals?.inferredCgpa ?? prev.cgpa,
      }));
      setSavedNotice(
        `Parsed "${data.fileName}" (${data.signals.allDetectedSkillIds.length} skills detected). Click Analyze Readiness to refresh.`
      );
    } catch {
      showError("Error uploading resume file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const simulatedReadiness = useMemo(() => {
    if (!readiness || simulatedSkillIds.length === 0) return null;
    return simulateWhatIfScore(profile, profile.targetRole, simulatedSkillIds);
  }, [readiness, profile, simulatedSkillIds]);

  const activeReadiness = simulatedReadiness ?? readiness;

  const toggleSimulatedSkill = (skillId: string) => {
    setSimulatedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  const handleApplySimulated = async () => {
    if (simulatedSkillIds.length === 0) return;
    const count = simulatedSkillIds.length;
    const mergedManual = Array.from(
      new Set([...(profile.manualSkillIds ?? []), ...simulatedSkillIds])
    );
    applySkillsToProfile(simulatedSkillIds);
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, manualSkillIds: mergedManual, saveToCohort: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data?.error || "Could not apply simulated skills. Please re-analyze.");
        return;
      }
      setReadiness(data.readiness);
      setDriveMatches(data.driveMatches ?? []);
      setSimulatedSkillIds([]);
      setSavedNotice(`Applied ${count} verified skill(s) to your active profile.`);
    } catch {
      showError("Network error while applying simulated skills.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--slate-12)] sm:text-3xl">
            Student Readiness &amp; Gap Workspace
          </h1>
          <p className="text-sm text-[var(--slate-11)]">
            Benchmark skills, project depth, and academic standing against target roles and campus drives.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <span className="font-mono-metric text-xs font-semibold text-[var(--slate-11)]">
            Presets:
          </span>
          <button
            type="button"
            onClick={() => handleLoadPreset("sde_competitive")}
            className="radix-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            Aarav (SDE)
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("fullstack_developing")}
            className="radix-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            Diya (Full-Stack)
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("data_intervention")}
            className="radix-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            Rohan (Data/ML)
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          ref={errorBannerRef}
          role="alert"
          tabIndex={-1}
          className="flex items-center gap-2.5 rounded-xl border border-[var(--red-6)] bg-[var(--red-3)] px-4 py-3 text-sm font-medium text-[var(--red-11)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[var(--jade-6)] bg-[var(--jade-3)] px-4 py-3 text-sm font-medium text-[var(--jade-11)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="no-print surface-card space-y-4 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--slate-6)] pb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--indigo-11)]">
              1. Candidate Profile &amp; Resume
            </h2>
            <span className="font-mono-metric text-[11px] text-[var(--slate-11)]">
              {profile.resumeText.length} chars
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="stu-name" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                Full Name
              </label>
              <input
                id="stu-name"
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
              />
            </div>

            <div>
              <label htmlFor="stu-branch" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                Branch / Dept
              </label>
              <select
                id="stu-branch"
                value={profile.branch}
                onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="stu-cgpa" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                CGPA (or %)
              </label>
              <input
                id="stu-cgpa"
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={profile.cgpa}
                onChange={(e) =>
                  setProfile({ ...profile, cgpa: Number.parseFloat(e.target.value) || 0 })
                }
                className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
              />
            </div>

            <div>
              <label htmlFor="stu-backlogs" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                Active Backlogs
              </label>
              <input
                id="stu-backlogs"
                type="number"
                min={0}
                max={20}
                value={profile.activeBacklogs}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    activeBacklogs: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                  })
                }
                className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="stu-role" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                Target Role
              </label>
              <select
                id="stu-role"
                value={profile.targetRole}
                onChange={(e) => setProfile({ ...profile, targetRole: e.target.value as RoleId })}
                className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="stu-dsa" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                DSA Comfort (1–5):{" "}
                <strong className="font-mono-metric text-[var(--indigo-11)]">
                  {profile.dsaLevel}
                </strong>
              </label>
              <input
                id="stu-dsa"
                type="range"
                min={1}
                max={5}
                value={profile.dsaLevel}
                onChange={(e) =>
                  setProfile({ ...profile, dsaLevel: Number.parseInt(e.target.value, 10) })
                }
                className="mt-2.5 w-full accent-[var(--indigo-9)]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="stu-resume" className="text-xs font-semibold text-[var(--slate-11)]">
                Resume Text (or upload .pdf / .txt)
              </label>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2.5 py-1 text-xs font-semibold text-[var(--indigo-11)] transition-colors hover:bg-[var(--indigo-4)]">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{uploading ? "Extracting..." : "Upload PDF/TXT"}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              id="stu-resume"
              rows={9}
              value={profile.resumeText}
              onChange={(e) => setProfile({ ...profile, resumeText: e.target.value })}
              placeholder="Paste your resume sections (Skills, Projects, Experience)..."
              className="font-mono-metric w-full rounded-xl border border-[var(--slate-6)] bg-[var(--slate-2)] p-3 text-xs leading-relaxed text-[var(--slate-12)]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void runAnalysis(false)}
              disabled={analyzing}
              className="radix-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--amber-9)]" aria-hidden="true" />
              )}
              <span>Analyze Readiness</span>
            </button>
            <button
              type="button"
              onClick={() => void runAnalysis(true)}
              disabled={analyzing}
              className="radix-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors"
              title="Save student to SQLite cohort for TPO Command Center"
            >
              <BookmarkCheck className="h-4 w-4 text-[var(--jade-11)]" aria-hidden="true" />
              <span>Save to Cohort</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print readiness report"
              className="radix-btn-secondary inline-flex items-center justify-center rounded-xl px-3 py-2.5 transition-colors"
              title="Print readiness report"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="space-y-5 lg:col-span-7">
          {activeReadiness ? (
            <>
              <div className="surface-card rounded-2xl p-5">
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <div className="flex flex-col items-center">
                    <ReadinessGauge score={activeReadiness.totalScore} tier={activeReadiness.tier} />
                    {simulatedReadiness && readiness && (
                      <span className="font-mono-metric mt-2 rounded-full border border-[var(--amber-6)] bg-[var(--amber-3)] px-3 py-0.5 text-xs font-bold text-[var(--amber-11)]">
                        What-If: {simulatedReadiness.totalScore - readiness.totalScore >= 0 ? "+" : ""}
                        {simulatedReadiness.totalScore - readiness.totalScore} pts
                      </span>
                    )}
                  </div>

                  <div className="w-full flex-1 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono-metric text-[11px] font-bold uppercase tracking-wider text-[var(--slate-11)]">
                          {activeReadiness.roleTitle}
                        </p>
                        <h2 className="text-xl font-bold text-[var(--slate-12)]">
                          {activeReadiness.tier}
                        </h2>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${
                          activeReadiness.eligibilityFlag === "clear"
                            ? "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]"
                            : "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]"
                        }`}
                      >
                        {activeReadiness.eligibilityFlag === "clear"
                          ? `Academic Clear (${activeReadiness.normalizedCgpa} CGPA)`
                          : activeReadiness.eligibilityFlag === "backlog_blocked"
                            ? "Backlog Eligibility Risk"
                            : `CGPA Below Benchmark (${activeReadiness.normalizedCgpa})`}
                      </span>
                    </div>

                    <HorizontalBarList
                      items={[
                        {
                          label: "Role Skill Coverage (45%)",
                          value: activeReadiness.breakdown.skillCoverageScore,
                          colorVar: "var(--indigo-9)",
                        },
                        {
                          label: "Project & Metrics Depth (25%)",
                          value: activeReadiness.breakdown.projectEvidenceScore,
                          colorVar: "var(--jade-9)",
                        },
                        {
                          label: "Academic Standing (15%)",
                          value: activeReadiness.breakdown.academicStandingScore,
                          colorVar: "var(--sky-9)",
                        },
                        {
                          label: "DSA & Mock Interview (15%)",
                          value: activeReadiness.breakdown.interviewDsaScore,
                          hint: activeReadiness.breakdown.interviewScoreIsVerified
                            ? "(Verified)"
                            : "(Estimated)",
                          colorVar: "var(--amber-9)",
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>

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
                        onClick={() => void handleApplySimulated()}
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
                  {(readiness?.highImpactGaps ?? []).slice(0, 6).map((gap) => {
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
                            onChange={() => toggleSimulatedSkill(gap.skillId)}
                            className="h-4 w-4 rounded accent-[var(--indigo-9)]"
                          />
                          <div>
                            <div className="font-semibold text-[var(--slate-12)]">
                              {gap.skillName}
                            </div>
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

              <div className="grid gap-5 md:grid-cols-2">
                <div className="surface-card rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-[var(--slate-12)]">
                    Role Skill Verification Matrix
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeReadiness.skillEvaluations.map((s) => (
                      <span
                        key={s.skillId}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          s.matchLevel === 1
                            ? "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]"
                            : s.matchLevel === 0.5
                              ? "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]"
                              : "border-[var(--slate-6)] bg-[var(--slate-3)] text-[var(--slate-11)]"
                        }`}
                      >
                        {s.matchLevel === 1 ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : s.matchLevel === 0.5 ? (
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{s.skillName}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-[var(--slate-12)]">
                    Resume Diagnostic Findings
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-[var(--slate-11)]">
                    {activeReadiness.strengths.map((st, i) => (
                      <li key={`str-${i}`} className="flex items-start gap-2 text-[var(--jade-11)]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{st}</span>
                      </li>
                    ))}
                    {activeReadiness.resumeFeedback.map((tip, i) => (
                      <li key={`tip-${i}`} className="flex items-start gap-2">
                        <AlertTriangle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--amber-9)]"
                          aria-hidden="true"
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="surface-card rounded-2xl p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
                  Matched Campus Placement Drives
                </h3>
                <div className="mt-3 divide-y divide-[var(--slate-6)]">
                  {driveMatches.map((m: StudentDriveMatch) => (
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
                          m.status === "READY"
                            ? "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]"
                            : m.status === "NEAR_READY"
                              ? "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
                              : m.status === "UPSKILL_NEEDED"
                                ? "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]"
                                : "border-[var(--red-6)] bg-[var(--red-3)] text-[var(--red-11)]"
                        }`}
                      >
                        {m.status.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="surface-card flex h-64 items-center justify-center rounded-2xl">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--indigo-9)]" aria-label="Loading readiness" />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
