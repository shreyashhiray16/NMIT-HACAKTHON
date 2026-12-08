# CampusPulse AI — Smart Placement Readiness & TPO Intelligence Hub

> **Project:** campuspulse-ai (`Build Smarter Ecosystems` — Campus Vertical)
> **Status:** implementing
> **Created:** 2026-12-08
> **Last Updated:** 2026-12-08

## Background

Campus placement cycles involve two disconnected workflows:
1. Students prepare blindly from generic checklists or ungrounded LLM chats without knowing which missing skills carry the highest readiness ROI or whether skills listed on their resume lack project proof.
2. Training & Placement Officers (TPOs) manually filter spreadsheets for CGPA/backlog cutoffs, spot at-risk students late, and lack quantitative visibility into which campus-wide skill workshop would unlock the most placement drive shortlists.

## Problem Statement

Students and institutional placement cells need a single, auditable decision-intelligence system that evaluates candidate readiness objectively, sequences upskilling without prerequisite conflicts, coaches interview delivery reliably even without external API availability, and matches cohorts to campus drives with actionable bottleneck analytics.

## Proposal

Build **CampusPulse AI** as a full-stack Next.js 15 (App Router + TypeScript + Tailwind CSS v4) web application powered by a **pure deterministic intelligence engine** and an **optional hybrid Gemini/OpenAI critique layer**:
- **Student Readiness & What-If Simulator (`/student`)**: PDF/TXT resume extraction, project-evidence vs. listed-only skill verification, weighted 4-pillar readiness score (`0–100`), live What-If skill toggling, and drive matching.
- **Adaptive DAG & ROI Roadmap (`/roadmap`)**: Kahn's topological sort over skill prerequisites + Readiness ROI sprint bin-packing within the student's weekly hour budget.
- **Hybrid Mock Interview Coach (`/interview`)**: Deterministic concept/STAR/clarity rubric (`0–100`) enriched by Gemini (`gemini-3.5-flash-lite` / `gemini-3.8-flash`) with a strict 6-second timeout fallback.
- **TPO Command Center (`/tpo`)**: Cohort score histogram, at-risk detection, highest-lift campus workshop recommendations, drive eligibility matrix, add-drive modal, and CSV shortlist export.

## Technical Details

- **Core Engine (`src/lib/engine/`)**: Side-effect-free TypeScript functions (`parseResumeText`, `evaluateStudentReadiness`, `simulateWhatIfScore`, `generateAdaptiveRoadmap`, `evaluateInterviewDeterministic`, `evaluateInterviewHybrid`, `matchStudentToDrive`, `computeTpoOverview`).
- **API Layer (`src/app/api/`)**: Zod-validated Next.js Node.js route handlers (`/api/parse-resume`, `/api/analyze`, `/api/roadmap`, `/api/interview`, `/api/tpo/overview`, `/api/tpo/drives`, `/api/tpo/students`, `/api/health`).
- **Persistence (`src/lib/db/repository.ts`)**: Turso LibSQL (`@libsql/client`) when `TURSO_DATABASE_URL` is provided; resilient global-memory seeded store (16 students, 5 drives) + browser `localStorage` state sync otherwise.
- **Security & Compliance**: `%PDF-` magic-byte check + 2 MB upload limit, prompt-injection sanitization for untrusted answers, HTTP security headers in `next.config.ts`, single `main` git branch, and `< 10 MB` repo size.

## Phases / Milestones

### Phase 1: Scaffold, Git Isolation & Security Config
- [x] Initialize standalone git repo on `main` isolated from parent `C:\Users\LOQ\.git`
- [x] Configure Next.js 15, TypeScript strict mode, Tailwind v4, Vitest, and security headers

### Phase 2: Domain Data & Deterministic Intelligence Engine
- [x] Author 36-skill DAG catalog (`src/lib/data/skills.ts`), 5 role benchmarks (`src/lib/data/roles.ts`), interview bank, and seeded cohort
- [x] Implement parser, multi-factor readiness scorer, Kahn DAG roadmap optimizer, interview rubric, and TPO analytics engine

### Phase 3: Persistence, API Routes & Hybrid AI Spike
- [x] Implement `StorageAdapter` (Turso + seeded fallback) and all 8 route endpoints
- [x] Validate Gemini API key live against `gemini-3.5-flash-lite` and add `Promise.race` 6s timeout guard

### Phase 4: Interactive UI & Visualizations
- [x] Build Landing, `/student`, `/roadmap`, `/interview`, and `/tpo` pages with zero-dependency SVG charts and dark/light mode

### Phase 5: Verification, Hardening & Documentation
- [x] Pass 16/16 Vitest unit + API integration tests, `next lint`, `next build`, and local HTTP `200` route probe
- [x] Write comprehensive `README.md` covering all hackathon rubric requirements

### Phase 6: Pre-Submission Hardening, GitHub Push & Public Vercel Deployment
- [ ] Run interactive browser E2E check covering PDF upload, What-If simulation, roadmap completion, live Hybrid AI interview, and TPO drive creation
- [ ] Commit all changes cleanly on single `main` branch (excluding `.env.local`) and push to public GitHub repo (`< 10 MB`)
- [ ] Deploy to Vercel with `GEMINI_API_KEY` configured in Vercel Env Vars and verify live public URL end-to-end

## Open Questions

- [ ] Will you attach an external Turso DB URL in Vercel, or run with the built-in seeded store + session memory for judging?
- [ ] What is the target public GitHub repository URL for pushing `main`?

## Out of Scope

- University SSO / LDAP authentication (intentionally omitted so judges can test all flows in 1 click without login walls)
- OCR for scanned image-only PDFs (gracefully prompts user to paste text instead)
- Multi-branch PR workflows (strictly prohibited by hackathon single-branch rule)

## References

- [README.md](file:///C:/Users/LOQ/ansel/Downloads/nmit/README.md)
- [PLAN.md](file:///C:/Users/LOQ/ansel/Downloads/nmit/.planning/PLAN.md)
- [assumptions.md](file:///C:/Users/LOQ/ansel/Downloads/nmit/.planning/assumptions.md)
