"use client";

import {
  AlertTriangle,
  Building2,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { HorizontalBarList } from "@/components/Charts";
import { BRANCH_OPTIONS } from "@/lib/data/constants";
import { ROLE_LIST } from "@/lib/data/roles";
import type { PlacementDrive, RoleId, StudentDriveMatch, TpoAnalyticsOverview } from "@/lib/types";

interface DriveCandidateRow extends StudentDriveMatch {
  studentId: string;
  studentName: string;
  branch: string;
  cgpa: number;
  activeBacklogs: number;
}

const PAGE_SIZE = 10;

const EMPTY_DRIVE_FORM = {
  id: "" as string,
  companyName: "",
  roleTitle: "",
  roleId: "sde" as RoleId,
  packageLpa: 10,
  minCgpa: 7.0,
  maxBacklogs: 0,
  minReadiness: 68,
  allowedBranches: ["CSE", "ISE", "AI&DS", "ECE"] as string[],
  driveDate: "2027-01-25",
  location: "Bengaluru",
};

function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map(sanitizeCsvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TpoCommandCenterPage() {
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [selectedDriveId, setSelectedDriveId] = useState<string>("drive-01");
  const [overview, setOverview] = useState<TpoAnalyticsOverview | null>(null);
  const [driveCandidates, setDriveCandidates] = useState<DriveCandidateRow[]>([]);
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [candidatePage, setCandidatePage] = useState(1);
  const [rosterPage, setRosterPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submittingDrive, setSubmittingDrive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [driveForm, setDriveForm] = useState(EMPTY_DRIVE_FORM);

  useEffect(() => {
    if (!showDriveModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDriveModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDriveModal]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        branch: branchFilter,
        driveId: selectedDriveId,
      });
      const res = await fetch(`/api/tpo/overview?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load TPO cohort analytics.");
        return;
      }
      setOverview(data.overview);
      setDriveCandidates(data.selectedDriveMatches ?? []);
      if (
        data.overview?.drives?.length > 0 &&
        !data.overview.drives.some((d: PlacementDrive) => d.id === selectedDriveId)
      ) {
        setSelectedDriveId(data.overview.drives[0].id);
      }
    } catch {
      setErrorMsg("Network error while loading TPO analytics.");
    } finally {
      setLoading(false);
    }
  }, [branchFilter, selectedDriveId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    setCandidatePage(1);
    setRosterPage(1);
  }, [searchQuery, branchFilter, atRiskOnly, selectedDriveId]);

  const openCreateModal = () => {
    setDriveForm({ ...EMPTY_DRIVE_FORM });
    setModalError(null);
    setShowDriveModal(true);
  };

  const openEditModal = (drive: PlacementDrive) => {
    setDriveForm({
      id: drive.id,
      companyName: drive.companyName,
      roleTitle: drive.roleTitle,
      roleId: drive.roleId,
      packageLpa: drive.packageLpa,
      minCgpa: drive.minCgpa,
      maxBacklogs: drive.maxBacklogs,
      minReadiness: drive.minReadiness,
      allowedBranches: [...drive.allowedBranches],
      driveDate: drive.driveDate,
      location: drive.location,
    });
    setModalError(null);
    setShowDriveModal(true);
  };

  const toggleAllowedBranch = (branch: string) => {
    setDriveForm((prev) => {
      const exists = prev.allowedBranches.includes(branch);
      const next = exists
        ? prev.allowedBranches.filter((b) => b !== branch)
        : [...prev.allowedBranches, branch];
      return { ...prev, allowedBranches: next.length > 0 ? next : prev.allowedBranches };
    });
  };

  const handleSaveDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingDrive(true);
    setErrorMsg(null);
    setModalError(null);
    const isEdit = Boolean(driveForm.id);
    try {
      const payload = isEdit ? driveForm : { ...driveForm, id: undefined };
      const res = await fetch("/api/tpo/drives", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Could not save placement drive.");
        return;
      }
      setShowDriveModal(false);
      setSelectedDriveId(data.drive.id);
      await loadOverview();
    } catch {
      setModalError("Network error while saving placement drive.");
    } finally {
      setSubmittingDrive(false);
    }
  };

  const handleDeleteDrive = async (id: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tpo/drives?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorMsg("Could not delete placement drive.");
        return;
      }
      await loadOverview();
    } catch {
      setErrorMsg("Network error while deleting placement drive.");
    }
  };

  const handleDeleteStudent = async (id: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tpo/students?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorMsg("Could not delete student record.");
        return;
      }
      await loadOverview();
    } catch {
      setErrorMsg("Network error while deleting student record.");
    }
  };

  const exportCohortCsv = () => {
    if (!overview) return;
    downloadCsv(`campuspulse-cohort-${branchFilter.toLowerCase()}.csv`, [
      ["Name", "Branch", "CGPA", "Backlogs", "Target Role", "Readiness Score", "Tier", "At Risk"],
      ...overview.students.map((s) => [
        s.name,
        s.branch,
        String(s.cgpa),
        String(s.activeBacklogs),
        s.targetRole,
        String(s.readinessScore),
        s.tier,
        s.isAtRisk ? "YES" : "NO",
      ]),
    ]);
  };

  const exportDriveShortlistCsv = () => {
    if (driveCandidates.length === 0) return;
    const activeDrive = overview?.drives.find((d) => d.id === selectedDriveId);
    const slug = (activeDrive?.companyName ?? selectedDriveId).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    downloadCsv(`shortlist-${slug}.csv`, [
      ["Student", "Branch", "CGPA", "Backlogs", "Readiness", "Required", "Status", "Notes"],
      ...driveCandidates.map((c) => [
        c.studentName,
        c.branch,
        String(c.cgpa),
        String(c.activeBacklogs),
        String(c.studentReadiness),
        String(c.requiredReadiness),
        c.status,
        c.ineligibleReasons.join("; ") ||
          (c.status === "READY"
            ? "Shortlist ready"
            : c.bridgeSkills.map((b) => b.skillName).join(", ")),
      ]),
    ]);
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredCandidates = useMemo(
    () =>
      driveCandidates.filter(
        (c) =>
          !normalizedSearch ||
          c.studentName.toLowerCase().includes(normalizedSearch) ||
          c.branch.toLowerCase().includes(normalizedSearch) ||
          c.status.toLowerCase().includes(normalizedSearch)
      ),
    [driveCandidates, normalizedSearch]
  );

  const filteredRoster = useMemo(
    () =>
      (overview?.students ?? []).filter((s) => {
        if (atRiskOnly && !s.isAtRisk) return false;
        if (!normalizedSearch) return true;
        return (
          s.name.toLowerCase().includes(normalizedSearch) ||
          s.branch.toLowerCase().includes(normalizedSearch) ||
          s.topGaps.some((g) => g.toLowerCase().includes(normalizedSearch))
        );
      }),
    [overview, atRiskOnly, normalizedSearch]
  );

  const totalCandidatePages = Math.max(1, Math.ceil(filteredCandidates.length / PAGE_SIZE));
  const pagedCandidates = filteredCandidates.slice(
    (candidatePage - 1) * PAGE_SIZE,
    candidatePage * PAGE_SIZE
  );

  const totalRosterPages = Math.max(1, Math.ceil(filteredRoster.length / PAGE_SIZE));
  const pagedRoster = filteredRoster.slice(
    (rosterPage - 1) * PAGE_SIZE,
    rosterPage * PAGE_SIZE
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--slate-12)] sm:text-3xl">
            TPO Placement Intelligence Command Center
          </h1>
          <p className="text-sm text-[var(--slate-11)]">
            SQLite-backed cohort analytics, highest-lift campus workshops, and automated drive matching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter cohort by branch"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
          >
            <option value="ALL">All Branches</option>
            {BRANCH_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="radix-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Drive</span>
          </button>

          <button
            type="button"
            onClick={exportDriveShortlistCsv}
            disabled={driveCandidates.length === 0}
            className="radix-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Shortlist CSV</span>
          </button>

          <button
            type="button"
            onClick={exportCohortCsv}
            disabled={!overview || overview.students.length === 0}
            className="radix-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Cohort CSV</span>
          </button>
        </div>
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
            onClick={() => void loadOverview()}
            className="rounded-lg border border-[var(--red-6)] bg-[var(--card-bg)] px-3 py-1 text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {loading || !overview ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--indigo-9)]" aria-label="Loading cohort overview" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--slate-11)]">
                <span>Cohort Size</span>
                <Users className="h-4 w-4 text-[var(--indigo-11)]" aria-hidden="true" />
              </div>
              <div className="font-mono-metric mt-1.5 text-3xl font-bold tabular-nums text-[var(--slate-12)]">
                {overview.totalStudents}
              </div>
              <div className="text-xs text-[var(--slate-11)]">Branch scope: {branchFilter}</div>
            </div>

            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--slate-11)]">
                <span>Avg Cohort Readiness</span>
                <TrendingUp className="h-4 w-4 text-[var(--jade-11)]" aria-hidden="true" />
              </div>
              <div className="font-mono-metric mt-1.5 text-3xl font-bold tabular-nums text-[var(--slate-12)]">
                {overview.avgReadinessScore} / 100
              </div>
              <div className="text-xs text-[var(--slate-11)]">Weighted 4-pillar index</div>
            </div>

            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--slate-11)]">
                <span>Ready / Competitive</span>
                <Building2 className="h-4 w-4 text-[var(--indigo-11)]" aria-hidden="true" />
              </div>
              <div className="font-mono-metric mt-1.5 text-3xl font-bold tabular-nums text-[var(--jade-11)]">
                {overview.placementReadyCount}
              </div>
              <div className="text-xs text-[var(--slate-11)]">Readiness &ge; 65/100</div>
            </div>

            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--slate-11)]">
                <span>At-Risk Students</span>
                <AlertTriangle className="h-4 w-4 text-[var(--red-11)]" aria-hidden="true" />
              </div>
              <div className="font-mono-metric mt-1.5 text-3xl font-bold tabular-nums text-[var(--red-11)]">
                {overview.atRiskCount}
              </div>
              <div className="text-xs text-[var(--slate-11)]">Score &lt; 50 or active backlogs</div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="surface-card rounded-2xl p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
                Cohort Readiness Score Distribution
              </h2>
              <HorizontalBarList
                items={overview.histogramBuckets.map((b) => ({
                  label: `Score ${b.range}`,
                  value: b.count,
                  max: Math.max(1, overview.totalStudents),
                  colorVar:
                    b.range.startsWith("85") || b.range.startsWith("70")
                      ? "var(--jade-9)"
                      : b.range.startsWith("55")
                        ? "var(--indigo-9)"
                        : "var(--amber-9)",
                }))}
              />
            </div>

            <div className="surface-card rounded-2xl p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
                Highest-Lift Campus Workshop Recommendations
              </h2>
              <p className="mb-3 text-xs text-[var(--slate-11)]">
                Ranked by how many Near-Ready student-drive matches a focused bootcamp unlocks:
              </p>
              <div className="space-y-2">
                {overview.bottlenecks.map((b) => (
                  <div
                    key={b.skillId}
                    className="surface-subtle flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm transition-colors hover:bg-[var(--slate-4)]"
                  >
                    <div>
                      <div className="font-semibold text-[var(--slate-12)]">{b.skillName}</div>
                      <div className="font-mono-metric text-xs text-[var(--slate-11)]">
                        {b.studentsMissingCount} missing • {b.recommendedWorkshopHours}h workshop
                      </div>
                    </div>
                    <span className="font-mono-metric shrink-0 rounded-lg border border-[var(--amber-6)] bg-[var(--amber-3)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--amber-11)]">
                      Unlocks {b.nearReadyPairsUnlocked}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Search bar shared across tables */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--slate-11)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search students by name, branch, status, or gap"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students by name, branch, status, or missing skill..."
                className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] py-1.5 pl-9 pr-3 text-sm text-[var(--slate-12)]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--slate-12)]">
              <input
                type="checkbox"
                checked={atRiskOnly}
                onChange={(e) => setAtRiskOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--red-9)]"
              />
              <span>Show At-Risk Roster Only</span>
            </label>
          </div>

          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
              Active Campus Drives — Select a Drive to Inspect Candidate Matches
            </h2>
            <div className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {overview.drives.map((d) => {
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
                        onClick={() => setSelectedDriveId(d.id)}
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
                          onClick={() => openEditModal(d)}
                          aria-label={`Edit ${d.companyName}`}
                          className="rounded p-1 text-[var(--slate-11)] hover:bg-[var(--slate-4)] hover:text-[var(--slate-12)]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDrive(d.id)}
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
                          <td className="font-mono-metric py-2.5 pr-3 font-semibold tabular-nums text-[var(--slate-12)]">
                            {c.studentReadiness} / {c.requiredReadiness}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`font-mono-metric rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                c.status === "READY"
                                  ? "border-[var(--jade-6)] bg-[var(--jade-3)] text-[var(--jade-11)]"
                                  : c.status === "NEAR_READY"
                                    ? "border-[var(--indigo-6)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
                                    : c.status === "UPSKILL_NEEDED"
                                      ? "border-[var(--amber-6)] bg-[var(--amber-3)] text-[var(--amber-11)]"
                                      : "border-[var(--red-6)] bg-[var(--red-3)] text-[var(--red-11)]"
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
                      Page {candidatePage} of {totalCandidatePages} ({filteredCandidates.length} matches)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={candidatePage <= 1}
                        onClick={() => setCandidatePage((p) => p - 1)}
                        className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={candidatePage >= totalCandidatePages}
                        onClick={() => setCandidatePage((p) => p + 1)}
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

          <div className="surface-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--slate-12)]">
                Student Cohort Roster ({filteredRoster.length})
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
                          onClick={() => void handleDeleteStudent(s.id)}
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
                  Page {rosterPage} of {totalRosterPages} ({filteredRoster.length} students)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={rosterPage <= 1}
                    onClick={() => setRosterPage((p) => p - 1)}
                    className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={rosterPage >= totalRosterPages}
                    onClick={() => setRosterPage((p) => p + 1)}
                    className="radix-btn-secondary rounded-lg px-2.5 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {showDriveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-drive-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDriveModal(false);
          }}
        >
          <form
            onSubmit={handleSaveDrive}
            className="surface-card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-drive-title" className="text-lg font-bold text-[var(--slate-12)]">
                {driveForm.id ? "Edit Placement Drive" : "Add Campus Placement Drive"}
              </h2>
              <button
                type="button"
                onClick={() => setShowDriveModal(false)}
                aria-label="Close drive modal"
                className="rounded-lg p-1.5 text-[var(--slate-11)] hover:bg-[var(--slate-3)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--red-6)] bg-[var(--red-3)] px-3 py-2 text-xs font-semibold text-[var(--red-11)]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="drive-company" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Company Name
                </label>
                <input
                  id="drive-company"
                  required
                  value={driveForm.companyName}
                  onChange={(e) => setDriveForm({ ...driveForm, companyName: e.target.value })}
                  placeholder="e.g., Vertex Systems"
                  className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="drive-role-title" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Role Title
                </label>
                <input
                  id="drive-role-title"
                  required
                  value={driveForm.roleTitle}
                  onChange={(e) => setDriveForm({ ...driveForm, roleTitle: e.target.value })}
                  placeholder="e.g., Graduate SDE"
                  className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
                />
              </div>

              <div>
                <label htmlFor="drive-role-id" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Benchmark Role
                </label>
                <select
                  id="drive-role-id"
                  value={driveForm.roleId}
                  onChange={(e) => setDriveForm({ ...driveForm, roleId: e.target.value as RoleId })}
                  className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
                >
                  {ROLE_LIST.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="drive-lpa" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Package (LPA)
                </label>
                <input
                  id="drive-lpa"
                  type="number"
                  step="0.5"
                  min={1}
                  value={driveForm.packageLpa}
                  onChange={(e) => {
                    const v = Number.parseFloat(e.target.value);
                    setDriveForm({ ...driveForm, packageLpa: Number.isNaN(v) ? 0 : v });
                  }}
                  className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
                />
              </div>

              <div>
                <label htmlFor="drive-cgpa" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Min CGPA
                </label>
                <input
                  id="drive-cgpa"
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={driveForm.minCgpa}
                  onChange={(e) => {
                    const v = Number.parseFloat(e.target.value);
                    setDriveForm({ ...driveForm, minCgpa: Number.isNaN(v) ? 0 : v });
                  }}
                  className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
                />
              </div>

              <div>
                <label htmlFor="drive-backlogs" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Max Backlogs
                </label>
                <input
                  id="drive-backlogs"
                  type="number"
                  min={0}
                  max={10}
                  value={driveForm.maxBacklogs}
                  onChange={(e) => {
                    const v = Number.parseInt(e.target.value, 10);
                    setDriveForm({
                      ...driveForm,
                      maxBacklogs: Number.isNaN(v) ? 0 : Math.max(0, v),
                    });
                  }}
                  className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
                />
              </div>

              <div>
                <label htmlFor="drive-readiness" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Min Readiness Score
                </label>
                <input
                  id="drive-readiness"
                  type="number"
                  min={20}
                  max={95}
                  value={driveForm.minReadiness}
                  onChange={(e) => {
                    const v = Number.parseInt(e.target.value, 10);
                    setDriveForm({
                      ...driveForm,
                      minReadiness: Number.isNaN(v) ? 20 : v,
                    });
                  }}
                  className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm tabular-nums text-[var(--slate-12)]"
                />
              </div>

              <div>
                <label htmlFor="drive-date" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Drive Date
                </label>
                <input
                  id="drive-date"
                  type="date"
                  value={driveForm.driveDate}
                  onChange={(e) => setDriveForm({ ...driveForm, driveDate: e.target.value })}
                  className="font-mono-metric w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="drive-location" className="mb-1 block text-xs font-semibold text-[var(--slate-11)]">
                  Location
                </label>
                <input
                  id="drive-location"
                  value={driveForm.location}
                  onChange={(e) => setDriveForm({ ...driveForm, location: e.target.value })}
                  className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[var(--slate-11)]">
                  Eligible Branches
                </span>
                <div className="flex flex-wrap gap-2">
                  {BRANCH_OPTIONS.map((b) => {
                    const checked = driveForm.allowedBranches.includes(b);
                    return (
                      <label
                        key={b}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          checked
                            ? "border-[var(--indigo-7)] bg-[var(--indigo-3)] text-[var(--indigo-11)]"
                            : "border-[var(--slate-6)] text-[var(--slate-11)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAllowedBranch(b)}
                          className="h-3.5 w-3.5 accent-[var(--indigo-9)]"
                        />
                        <span>{b}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingDrive}
              className="radix-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submittingDrive
                ? "Saving Drive..."
                : driveForm.id
                  ? "Save Drive Changes"
                  : "Create Drive & Compute Matches"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
