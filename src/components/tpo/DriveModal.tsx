"use client";

import { AlertTriangle, X } from "lucide-react";
import React from "react";
import { BRANCH_OPTIONS } from "@/lib/data/constants";
import { ROLE_LIST } from "@/lib/data/roles";
import { useDialogFocus } from "@/lib/ui/useDialogFocus";
import type { RoleId } from "@/lib/types";

export interface DriveFormState {
  id: string;
  companyName: string;
  roleTitle: string;
  roleId: RoleId;
  packageLpa: number;
  minCgpa: number;
  maxBacklogs: number;
  minReadiness: number;
  allowedBranches: string[];
  driveDate: string;
  location: string;
}

export const EMPTY_DRIVE_FORM: DriveFormState = {
  id: "",
  companyName: "",
  roleTitle: "",
  roleId: "sde",
  packageLpa: 10,
  minCgpa: 7.0,
  maxBacklogs: 0,
  minReadiness: 68,
  allowedBranches: ["CSE", "ISE", "AI&DS", "ECE"],
  driveDate: "2027-01-25",
  location: "Bengaluru",
};

interface DriveModalProps {
  driveForm: DriveFormState;
  submitting: boolean;
  modalError: string | null;
  onChangeForm: React.Dispatch<React.SetStateAction<DriveFormState>>;
  onToggleBranch: (branch: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

/** Accessible Create / Edit Placement Drive modal dialog for Training & Placement Officers. */
export function DriveModal({
  driveForm,
  submitting,
  modalError,
  onChangeForm,
  onToggleBranch,
  onSubmit,
  onClose,
}: DriveModalProps) {
  const dialogRef = useDialogFocus<HTMLDivElement>();

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-drive-title"
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={onSubmit}
        className="surface-card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="add-drive-title" className="text-lg font-bold text-[var(--slate-12)]">
            {driveForm.id ? "Edit Placement Drive" : "Add Campus Placement Drive"}
          </h2>
          <button
            type="button"
            onClick={onClose}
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
              autoFocus
              value={driveForm.companyName}
              onChange={(e) => onChangeForm({ ...driveForm, companyName: e.target.value })}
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
              onChange={(e) => onChangeForm({ ...driveForm, roleTitle: e.target.value })}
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
              onChange={(e) => onChangeForm({ ...driveForm, roleId: e.target.value as RoleId })}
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
                onChangeForm({ ...driveForm, packageLpa: Number.isNaN(v) ? 0 : v });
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
                onChangeForm({ ...driveForm, minCgpa: Number.isNaN(v) ? 0 : v });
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
                onChangeForm({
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
                onChangeForm({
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
              onChange={(e) => onChangeForm({ ...driveForm, driveDate: e.target.value })}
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
              onChange={(e) => onChangeForm({ ...driveForm, location: e.target.value })}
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
                      onChange={() => onToggleBranch(b)}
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
          disabled={submitting}
          className="radix-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {submitting
            ? "Saving Drive..."
            : driveForm.id
              ? "Save Drive Changes"
              : "Create Drive & Compute Matches"}
        </button>
      </form>
    </div>
  );
}
