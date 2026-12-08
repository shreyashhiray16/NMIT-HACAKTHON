"use client";

import {
  BarChart3,
  BookOpen,
  Compass,
  Info,
  MessageSquareCode,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useDialogFocus } from "@/lib/ui/useDialogFocus";
import { useStudentContext } from "./StudentContext";

const NAV_ITEMS = [
  { href: "/student", label: "Student Readiness", icon: UserCheck },
  { href: "/roadmap", label: "Adaptive Roadmap", icon: Compass },
  { href: "/interview", label: "Mock Interview", icon: MessageSquareCode },
  { href: "/tpo", label: "TPO Command Center", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const { darkMode, toggleDarkMode } = useStudentContext();
  const [showFormula, setShowFormula] = useState(false);
  const formulaDialogRef = useDialogFocus<HTMLDivElement>(showFormula);

  useEffect(() => {
    if (!showFormula) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowFormula(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFormula]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--slate-6)] bg-[var(--card-bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg font-bold tracking-tight transition-opacity hover:opacity-90"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--slate-6)] bg-black shadow-xs">
              <Image
                src="/nmit-logo.png"
                alt="NMIT CampusPulse AI Logo"
                width={40}
                height={40}
                className="h-full w-full object-cover"
                priority
              />
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-extrabold text-[var(--slate-12)]">CampusPulse</span>
              <span className="font-mono-metric rounded bg-[var(--amber-3)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--amber-11)]">
                NMIT
              </span>
            </div>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-[var(--indigo-9)] text-white shadow-xs"
                      : "text-[var(--slate-11)] hover:bg-[var(--indigo-3)] hover:text-[var(--indigo-11)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFormula(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-3 py-1.5 text-xs font-semibold text-[var(--indigo-11)] transition-colors duration-150 hover:bg-[var(--indigo-4)]"
              title="View explainable scoring formula"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Scoring Logic</span>
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="radix-btn-secondary rounded-lg p-2 transition-colors duration-150"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[var(--amber-9)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--slate-11)]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <nav
          aria-label="Mobile Navigation"
          className="flex gap-1.5 overflow-x-auto border-t border-[var(--slate-6)] px-3 py-2 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--indigo-9)] text-white"
                    : "bg-[var(--slate-3)] text-[var(--slate-11)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {showFormula && (
        <div
          ref={formulaDialogRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scoring-modal-title"
          tabIndex={-1}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFormula(false);
          }}
        >
          <div className="surface-card max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--indigo-3)] text-[var(--indigo-11)]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 id="scoring-modal-title" className="text-lg font-bold text-[var(--slate-12)]">
                  Explainable Readiness Formula
                </h2>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setShowFormula(false)}
                className="rounded-lg p-1.5 text-[var(--slate-11)] transition-colors hover:bg-[var(--slate-3)] hover:text-[var(--slate-12)]"
                aria-label="Close scoring logic dialog"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[var(--slate-11)]">
              <p>
                Every readiness index (0–100) is computed deterministically from four auditable
                engineering and academic signals—zero black-box guesswork:
              </p>
              <ul className="surface-subtle space-y-2.5 rounded-xl p-4">
                <li>
                  <strong className="font-mono-metric text-[var(--indigo-11)]">
                    45% Role Skill Coverage:
                  </strong>{" "}
                  Must-have skills carry weight 3, Core 2, Bonus 1. Project-proven skills earn{" "}
                  <strong className="text-[var(--slate-12)]">100% credit</strong>; listed-only
                  keywords earn <strong className="text-[var(--slate-12)]">50% credit</strong>.
                </li>
                <li>
                  <strong className="font-mono-metric text-[var(--indigo-11)]">
                    25% Project &amp; Evidence Depth:
                  </strong>{" "}
                  Counts engineering ownership verbs, quantified metrics (%, latency, scale), and
                  role-tech overlap.
                </li>
                <li>
                  <strong className="font-mono-metric text-[var(--indigo-11)]">
                    15% Academic Standing:
                  </strong>{" "}
                  Normalizes CGPA/percentage onto a 10-point scale and enforces active-backlog gates.
                </li>
                <li>
                  <strong className="font-mono-metric text-[var(--indigo-11)]">
                    15% DSA &amp; Interview Readiness:
                  </strong>{" "}
                  Blends DSA proficiency with verified Mock Interview rubric scores.
                </li>
              </ul>
              <div className="flex items-start gap-2 rounded-xl border border-[var(--amber-6)] bg-[var(--amber-3)] p-3 text-xs text-[var(--amber-11)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Fairness Guardrail: Personal identifiers (name, email, demographics) are never
                  used in scoring. Roadmaps sequence prerequisites via Kahn&apos;s DAG sort ranked by
                  Readiness ROI.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
