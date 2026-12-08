"use client";

import {
  AlertTriangle,
  Building2,
  Download,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { HorizontalBarList } from "@/components/Charts";
import { CohortRosterTable } from "@/components/tpo/CohortRosterTable";
import {
  type DriveCandidateRow,
  DriveMatchesSection,
} from "@/components/tpo/DriveMatchesSection";
import { DriveModal, type DriveFormState, EMPTY_DRIVE_FORM } from "@/components/tpo/DriveModal";
import { BRANCH_OPTIONS } from "@/lib/data/constants";
import type { PlacementDrive, TpoAnalyticsOverview } from "@/lib/types";
import { downloadCsv } from "@/lib/ui/badges";

const PAGE_SIZE = 10;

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
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    authenticated: boolean;
  } | null>(null);
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingDrive, setSubmittingDrive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [driveForm, setDriveForm] = useState<DriveFormState>(EMPTY_DRIVE_FORM);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/tpo/auth");
        const data = await res.json();
        if (!active) return;
        setAuthStatus({
          configured: Boolean(data.configured),
          authenticated: Boolean(data.authenticated),
        });
        setAuthError(data.error ?? null);
      } catch {
        if (!active) return;
        setAuthStatus({ configured: true, authenticated: false });
        setAuthError("Could not verify TPO administrator session. Please retry.");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showDriveModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDriveModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDriveModal]);

  const loadOverview = useCallback(async () => {
    if (!authStatus?.authenticated) return;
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
  }, [authStatus?.authenticated, branchFilter, selectedDriveId]);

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/tpo/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Administrator sign-in failed.");
        return;
      }
      setAuthPassword("");
      setAuthStatus({ configured: true, authenticated: true });
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/tpo/auth", { method: "DELETE" });
      if (!res.ok) {
        setAuthError("Could not sign out. Please retry.");
        return;
      }
      setAuthStatus({ configured: true, authenticated: false });
      setOverview(null);
      setDriveCandidates([]);
    } catch {
      setAuthError("Network error while signing out.");
    } finally {
      setAuthBusy(false);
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

  if (!authStatus) {
    return (
      <div role="status" className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--slate-11)]">
        {authError || "Checking TPO administrator access…"}
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <section className="surface-card mx-auto max-w-md space-y-4 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <KeyRound className="h-6 w-6 text-[var(--indigo-11)]" aria-hidden="true" />
          <h1 className="text-xl font-bold text-[var(--slate-12)]">TPO Administrator Sign In</h1>
        </div>
        {authStatus.configured ? (
          <form onSubmit={(e) => void handleLogin(e)} className="space-y-3">
            <label htmlFor="tpo-admin-password" className="block text-sm font-medium text-[var(--slate-11)]">
              Administrator password
            </label>
            <input
              id="tpo-admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="w-full rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
            />
            {authError && <p role="alert" className="text-sm text-[var(--red-11)]">{authError}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="radix-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {authBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Sign In
            </button>
          </form>
        ) : (
          <div role="alert" className="space-y-2 text-sm text-[var(--red-11)]">
            <p>{authError || "TPO administrator access is not configured for this deployment."}</p>
            <p>Set a TPO_ADMIN_PASSWORD of at least 24 characters in the server environment.</p>
          </div>
        )}
      </section>
    );
  }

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
          {authStatus.configured && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={authBusy}
              className="radix-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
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

          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="relative min-w-[220px] flex-1">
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

          <DriveMatchesSection
            drives={overview.drives}
            selectedDriveId={selectedDriveId}
            pagedCandidates={pagedCandidates}
            totalFilteredCandidates={filteredCandidates.length}
            candidatePage={candidatePage}
            totalCandidatePages={totalCandidatePages}
            onSelectDrive={setSelectedDriveId}
            onEditDrive={openEditModal}
            onDeleteDrive={(id) => void handleDeleteDrive(id)}
            onChangePage={setCandidatePage}
          />

          <CohortRosterTable
            pagedRoster={pagedRoster}
            totalFilteredCount={filteredRoster.length}
            rosterPage={rosterPage}
            totalRosterPages={totalRosterPages}
            onDeleteStudent={(id) => void handleDeleteStudent(id)}
            onChangePage={setRosterPage}
          />
        </>
      )}

      {showDriveModal && (
        <DriveModal
          driveForm={driveForm}
          submitting={submittingDrive}
          modalError={modalError}
          onChangeForm={setDriveForm}
          onToggleBranch={toggleAllowedBranch}
          onSubmit={(e) => void handleSaveDrive(e)}
          onClose={() => setShowDriveModal(false)}
        />
      )}
    </div>
  );
}
