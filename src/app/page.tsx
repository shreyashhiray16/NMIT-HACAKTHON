"use client";

import {
  ArrowRight,
  BarChart3,
  Compass,
  Cpu,
  Database,
  FileText,
  GraduationCap,
  MessageSquareCode,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStudentContext } from "@/components/StudentContext";

export default function HomePage() {
  const router = useRouter();
  const { loadPreset } = useStudentContext();

  const handleDemoStart = (
    preset: "sde_competitive" | "fullstack_developing" | "data_intervention"
  ) => {
    loadPreset(preset);
    router.push("/student");
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Enterprise Gateway Hero */}
      <section className="surface-card relative overflow-hidden rounded-2xl p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--slate-6)] bg-black shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/nmit-logo.png"
                  alt="Nutan Maharashtra Institute of Engineering & Technology Crest"
                  width={48}
                  height={48}
                  className="h-full w-full object-cover"
                />
              </span>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-3 py-1 text-xs font-semibold text-[var(--indigo-11)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--amber-9)]" aria-hidden="true" />
                NMIT Smart Campus Ecosystem • Placement Intelligence
              </div>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--slate-12)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              Replace Resume Guesswork with{" "}
              <span className="text-[var(--indigo-11)]">Auditable Readiness</span>.
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[var(--slate-11)] sm:text-base">
              CampusPulse AI connects students and Training &amp; Placement Cells through an
              explainable multi-factor scorer, prerequisite-safe ROI study roadmaps, hybrid Gemini
              interview coaching, and live campus drive analytics backed by SQLite.
            </p>

            {/* Enterprise Gateway Dual-Persona Path Selection */}
            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <Link
                href="/student"
                className="radix-btn-primary group flex items-center justify-between rounded-xl px-4 py-3.5 shadow-xs transition-colors duration-150"
              >
                <div className="flex items-center gap-3">
                  <GraduationCap className="h-5 w-5 shrink-0 text-[var(--amber-9)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-medium text-white/80">I am a Student</div>
                    <div className="text-sm font-bold text-white">Open Readiness Workspace</div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>

              <Link
                href="/tpo"
                className="radix-btn-secondary group flex items-center justify-between rounded-xl px-4 py-3.5 transition-colors duration-150"
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 shrink-0 text-[var(--indigo-11)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-medium text-[var(--slate-11)]">
                      I am a Placement Officer
                    </div>
                    <div className="text-sm font-bold text-[var(--slate-12)]">
                      Open TPO Command Center
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--indigo-11)] transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right: Data-Dense System Snapshot Card */}
          <div className="surface-subtle rounded-xl p-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[var(--slate-6)] pb-3">
              <span className="font-mono-metric text-xs font-bold uppercase tracking-wider text-[var(--indigo-11)]">
                Engine Telemetry
              </span>
              <span className="rounded-full border border-[var(--jade-6)] bg-[var(--jade-3)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--jade-11)]">
                Deterministic + AI
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="surface-card rounded-lg p-3">
                <div className="text-[11px] font-medium text-[var(--slate-11)]">Skill Taxonomy</div>
                <div className="font-mono-metric mt-0.5 text-xl font-bold tabular-nums text-[var(--slate-12)]">
                  36 Nodes
                </div>
                <div className="text-[11px] font-medium text-[var(--indigo-11)]">Cycle-free DAG</div>
              </div>
              <div className="surface-card rounded-lg p-3">
                <div className="text-[11px] font-medium text-[var(--slate-11)]">Role Benchmarks</div>
                <div className="font-mono-metric mt-0.5 text-xl font-bold tabular-nums text-[var(--slate-12)]">
                  5 Tracks
                </div>
                <div className="text-[11px] font-medium text-[var(--amber-11)]">Weighted 3 / 2 / 1</div>
              </div>
              <div className="surface-card rounded-lg p-3">
                <div className="text-[11px] font-medium text-[var(--slate-11)]">Cohort Seed</div>
                <div className="font-mono-metric mt-0.5 text-xl font-bold tabular-nums text-[var(--slate-12)]">
                  16 Profiles
                </div>
                <div className="text-[11px] text-[var(--slate-11)]">5 live drives</div>
              </div>
              <div className="surface-card rounded-lg p-3">
                <div className="text-[11px] font-medium text-[var(--slate-11)]">Persistence</div>
                <div className="font-mono-metric mt-0.5 text-xl font-bold text-[var(--slate-12)]">
                  SQLite
                </div>
                <div className="text-[11px] font-medium text-[var(--jade-11)]">Auto-migrated</div>
              </div>
            </div>
          </div>
        </div>

        {/* 1-Click Sample Student Presets */}
        <div className="mt-7 border-t border-[var(--slate-6)] pt-5">
          <p className="font-mono-metric mb-3 text-xs font-bold uppercase tracking-wider text-[var(--slate-11)]">
            Instant Sandbox — Load a Campus Student Profile in 1 Click
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => handleDemoStart("sde_competitive")}
              className="surface-subtle rounded-xl p-3.5 text-left transition-colors duration-150 hover:border-[var(--indigo-7)] hover:bg-[var(--indigo-3)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--slate-12)]">Aarav Sharma</span>
                <span className="font-mono-metric rounded border border-[var(--jade-6)] bg-[var(--jade-3)] px-2 py-0.5 text-[11px] font-bold text-[var(--jade-11)]">
                  SDE • 8.4 CGPA
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--slate-11)]">
                Internship-backed Java/SQL/Docker profile with minor System Design gaps.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleDemoStart("fullstack_developing")}
              className="surface-subtle rounded-xl p-3.5 text-left transition-colors duration-150 hover:border-[var(--indigo-7)] hover:bg-[var(--indigo-3)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--slate-12)]">Diya Nair</span>
                <span className="font-mono-metric rounded border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2 py-0.5 text-[11px] font-bold text-[var(--indigo-11)]">
                  Full-Stack • 7.5
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--slate-11)]">
                React/Node builder missing TypeScript project proof, SQL, and Vitest coverage.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleDemoStart("data_intervention")}
              className="surface-subtle rounded-xl p-3.5 text-left transition-colors duration-150 hover:border-[var(--indigo-7)] hover:bg-[var(--indigo-3)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--slate-12)]">Rohan Kulkarni</span>
                <span className="font-mono-metric rounded border border-[var(--amber-6)] bg-[var(--amber-3)] px-2 py-0.5 text-[11px] font-bold text-[var(--amber-11)]">
                  Data/ML • 1 Backlog
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--slate-11)]">
                Backlog-gated student needing Pandas, Statistics, and Scikit-Learn deliverables.
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Core Platform Modules */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/student"
          className="surface-card group rounded-2xl p-5 transition-all duration-150 hover:border-[var(--indigo-7)] hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--indigo-3)] text-[var(--indigo-11)]">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--slate-12)] group-hover:text-[var(--indigo-11)]">
            1. Evidence Analyzer
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--slate-11)]">
            Extracts PDF/text resumes, weights project-verified skills at 2x listed keywords, and
            simulates What-If gains live.
          </p>
        </Link>

        <Link
          href="/roadmap"
          className="surface-card group rounded-2xl p-5 transition-all duration-150 hover:border-[var(--indigo-7)] hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--jade-3)] text-[var(--jade-11)]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--slate-12)] group-hover:text-[var(--indigo-11)]">
            2. DAG + ROI Roadmap
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--slate-11)]">
            Orders prerequisites via Kahn&apos;s algorithm, prioritizes by score-per-hour ROI, and
            packs weekly sprints.
          </p>
        </Link>

        <Link
          href="/interview"
          className="surface-card group rounded-2xl p-5 transition-all duration-150 hover:border-[var(--indigo-7)] hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--amber-3)] text-[var(--amber-11)]">
            <MessageSquareCode className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--slate-12)] group-hover:text-[var(--indigo-11)]">
            3. Hybrid Mock Coach
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--slate-11)]">
            Grades technical concepts, STAR structure &amp; metrics deterministically with optional
            Gemini Flash critique.
          </p>
        </Link>

        <Link
          href="/tpo"
          className="surface-card group rounded-2xl p-5 transition-all duration-150 hover:border-[var(--indigo-7)] hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sky-3)] text-[var(--sky-11)]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--slate-12)] group-hover:text-[var(--indigo-11)]">
            4. TPO Command Center
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--slate-11)]">
            Automates drive eligibility matrices, flags at-risk students, and ranks highest-lift
            campus workshops.
          </p>
        </Link>
      </section>

      {/* Architectural Guarantees */}
      <section className="surface-card grid gap-4 rounded-2xl p-5 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[var(--indigo-11)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-[var(--slate-12)]">
              Zero Single-Point Failures
            </h3>
            <p className="text-xs text-[var(--slate-11)]">
              Deterministic scoring &amp; rubric fallback keep every flow operational even offline.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--jade-11)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-[var(--slate-12)]">
              Radix 12-Step Contrast
            </h3>
            <p className="text-xs text-[var(--slate-11)]">
              Calibrated APCA/WCAG light &amp; dark scales, focus rings, and zero demographic inputs.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[var(--amber-11)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-[var(--slate-12)]">
              SQLite Relational Store
            </h3>
            <p className="text-xs text-[var(--slate-11)]">
              Normalized student, drive, analysis, and interview tables backed by local/cloud LibSQL.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
