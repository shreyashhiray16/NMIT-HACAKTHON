# Implementation Plan: CampusPulse AI

> Full-stack Next.js 15 placement readiness, adaptive DAG roadmap, hybrid mock interview coach, and TPO analytics platform for the "Build Smarter Ecosystems" Campus vertical.

## Metadata
- **Spec:** [.planning/spec.md](file:///C:/Users/LOQ/ansel/Downloads/nmit/.planning/spec.md)
- **Target repo:** `c:/Users/LOQ/ansel/Downloads/nmit` (standalone `main` branch)
- **Generated:** 2026-12-08
- **Status:** in-progress (Phases 1–5 complete; Phase 6 verification & deployment pending)

## Architecture Overview

CampusPulse AI cleanly separates pure TypeScript decision engines (`src/lib/engine/*`) from Next.js Route Handlers (`src/app/api/*`) and React App Router UI (`src/app/*`, `src/components/*`). All intelligence runs deterministically out-of-the-box, while `src/lib/ai/llmAdapter.ts` optionally enriches interview feedback via Gemini (`gemini-3.5-flash-lite` / `gemini-3.8-flash`) or OpenAI (`gpt-4o-mini`), and `src/lib/db/repository.ts` optionally persists to Turso LibSQL.

## Phases

### Phase 1: Scaffold & Git Hygiene
**Goal:** Establish an isolated Next.js 15 + TypeScript + Tailwind v4 + Vitest workspace on a single `main` branch.
**Depends on:** none

#### Tasks
- [x] **1.1 Initialize isolated git repo & project configs**
  - **Files:** `.gitignore`, `.env.example`, `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `eslint.config.mjs`
  - **Action:** Create
  - **Details:** Run `git init -b main` inside `nmit/`, configure security headers in `next.config.ts`, and exclude `.env*.local`, `node_modules`, and `.next`.

#### Definition of Done
- [x] `npm install` completes cleanly and `git check-ignore -v .env.local` confirms secrets are ignored.

---

### Phase 2: Domain Data & Deterministic Intelligence Engine
**Goal:** Implement explainable scoring, DAG scheduling, rubric grading, and TPO cohort matching as pure TypeScript modules.
**Depends on:** Phase 1

#### Tasks
- [x] **2.1 Define types and domain knowledge graphs**
  - **Files:** `src/lib/types.ts`, `src/lib/data/skills.ts`, `src/lib/data/roles.ts`, `src/lib/data/questions.ts`, `src/lib/data/seedCohort.ts`
  - **Action:** Create
  - **Details:** Define `SkillNode`, `RoleBenchmark` (5 roles), `InterviewQuestion`, `PlacementDrive`, and 16 realistic cohort profiles.
- [x] **2.2 Implement scoring, DAG roadmap, interview, and TPO engines**
  - **Files:** `src/lib/engine/resumeParser.ts`, `src/lib/engine/readinessScorer.ts`, `src/lib/engine/roadmapGenerator.ts`, `src/lib/engine/interviewCoach.ts`, `src/lib/engine/tpoAnalytics.ts`
  - **Action:** Create
  - **Details:** Implement `parseResumeText`, `evaluateStudentReadiness`, `simulateWhatIfScore`, `generateAdaptiveRoadmap` (Kahn's algorithm + ROI priority queue), `evaluateInterviewDeterministic`, `matchStudentToDrive`, and `computeTpoOverview`.

#### Definition of Done
- [x] `npx vitest run src/lib/engine/engine.test.ts` passes all 9 unit tests (including cycle detection, alias disambiguation, and budget bounds).

---

### Phase 3: Persistence, API Layer & Hybrid AI Adapter
**Goal:** Expose Zod-validated endpoints with Turso/memory fallback and timeout-safe Gemini critique.
**Depends on:** Phase 2

#### Tasks
- [x] **3.1 Build persistence repository & optional LLM adapter**
  - **Files:** `src/lib/db/repository.ts`, `src/lib/ai/llmAdapter.ts`
  - **Action:** Create / Extended to SQLite
  - **Details:** Implement normalized SQLite schema (`student_profiles`, `placement_drives`, `interview_attempts`, `readiness_analyses`) via `@libsql/client` (`./.data/campuspulse.db` locally, `/tmp/campuspulse.db` on Vercel, `:memory:` in tests, or remote Turso via `TURSO_DATABASE_URL`) plus `fetchOptionalLlmCritique` (`gemini-3.5-flash-lite` -> `gemini-3.8-flash`, 6s `Promise.race` timeout).
- [x] **3.2 Build all 8 Next.js route handlers**
  - **Files:** `src/app/api/health/route.ts`, `src/app/api/parse-resume/route.ts`, `src/app/api/analyze/route.ts`, `src/app/api/roadmap/route.ts`, `src/app/api/interview/route.ts`, `src/app/api/tpo/overview/route.ts`, `src/app/api/tpo/drives/route.ts`, `src/app/api/tpo/students/route.ts`
  - **Action:** Create
  - **Details:** Enforce Zod input schemas, 2 MB upload limit, `%PDF-` signature validation via `unpdf`, and HTTP `400/415/422` error responses.

#### Definition of Done
- [x] `npx vitest run src/app/api/api.test.ts` passes all 7 integration tests.

---

### Phase 4: Interactive Frontend UI
**Goal:** Deliver responsive, accessible, synchronized dashboards for both Students and TPOs.
**Depends on:** Phase 3

#### Tasks
- [x] **4.1 Build shared state, navigation & custom SVG charts**
  - **Files:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/StudentContext.tsx`, `src/components/Navbar.tsx`, `src/components/Charts.tsx`
  - **Action:** Create
  - **Details:** Implement `StudentProvider` (`localStorage` sync), `ReadinessGauge`, `HorizontalBarList`, `TrajectoryLineChart`, dark/light toggle, and explainable Scoring Logic modal.
- [x] **4.2 Build 5 interactive routes**
  - **Files:** `src/app/page.tsx`, `src/app/student/page.tsx`, `src/app/roadmap/page.tsx`, `src/app/interview/page.tsx`, `src/app/tpo/page.tsx`
  - **Action:** Create
  - **Details:** Wire 1-click presets, PDF/TXT upload, live What-If simulator, weekly hours slider, mock interview rubric + history, drive matcher table, add-drive modal, and CSV export.

#### Definition of Done
- [x] `npm run lint` passes with 0 errors and `npm run build` compiles all 16 static/dynamic routes.

---

### Phase 5: Documentation & Baseline Verification
**Goal:** Document methodology and confirm local production server health.
**Depends on:** Phase 4

#### Tasks
- [x] **5.1 Author `README.md` & verify production routes**
  - **Files:** `README.md`
  - **Action:** Create
  - **Details:** Document vertical, problem, solution, mathematical logic, stack, assumptions, and setup; probe `next start` routes for HTTP `200`.

#### Definition of Done
- [x] All 16 tests pass, `next build` succeeds, repo size < 1 MB, all routes return HTTP `200`.

---

### Phase 6: Pre-Submission QA, GitHub Push & Public Vercel Deployment
**Goal:** Eliminate remaining open assumptions (#6–#9 in `assumptions.md`) and ship a verified public submission.
**Depends on:** Phase 5

#### Tasks
- [x] **6.1 Live Hybrid AI & real PDF spike verification**
  - **Files:** `src/lib/ai/llmAdapter.ts`, `src/app/api/parse-resume/route.ts`
  - **Action:** Verified
  - **Details:** Verified `POST /api/interview` returns `evaluationMode === "hybrid-ai"` with valid `LlmCritiqueSchema` JSON from `gemini-3.5-flash-lite`, and `POST /api/parse-resume` extracts skills cleanly from a real binary `.pdf`.
- [ ] **6.2 Interactive browser E2E QA**
  - **Files:** `src/app/student/page.tsx`, `src/app/roadmap/page.tsx`, `src/app/interview/page.tsx`, `src/app/tpo/page.tsx`
  - **Action:** SSR + API flows verified; Chrome DevTools unavailable (`DevToolsActivePort` ENOENT)
  - **Details:** Verified all 5 SSR pages (`200 OK`) and full API mutation sequence (`/api/analyze`, `/api/roadmap`, `/api/tpo/drives`, `/api/tpo/overview`); perform a quick visual click-through in your browser after starting `npm run dev` or deploying to Vercel.
- [ ] **6.3 Git commit, single-branch GitHub push & Vercel deployment**
  - **Files:** `.gitignore`, `.env.local` (must remain untracked)
  - **Action:** Commit & Deploy
  - **Details:** Verify `git status` excludes `.env.local`, commit on `main`, push to new public GitHub repo (`git branch -a` shows only `main`, repo `< 10 MB`), deploy to Vercel with `GEMINI_API_KEY` set in Project Settings, and smoke-test the live `*.vercel.app` URL.

#### Definition of Done
- [ ] Public GitHub repo has 1 branch (`main`), size `< 10 MB`, no leaked secrets.
- [ ] Public Vercel URL serves all 5 pages and `/api/health` returns `aiMode: "gemini"`.

## File Change Map

| File | Phase(s) | Action | Summary |
|------|----------|--------|---------|
| `src/lib/types.ts` | 2 | Create | Domain interfaces for skills, roles, roadmaps, interviews, drives |
| `src/lib/data/*` | 2 | Create | 36-skill graph, 5 role benchmarks, 8 interview prompts, 16-student seed |
| `src/lib/engine/*` | 2 | Create | Deterministic parser, scorer, Kahn DAG optimizer, interview & TPO engines |
| `src/lib/ai/llmAdapter.ts` | 3, 6 | Create / Verify | Optional Gemini (`gemini-3.5-flash-lite`) & OpenAI critique adapter |
| `src/lib/db/repository.ts` | 3 | Create | Turso LibSQL + seeded memory persistence adapter |
| `src/app/api/*` | 3 | Create | 8 Zod-validated route handlers + Vitest API integration tests |
| `src/components/*` & `src/app/*/page.tsx` | 4, 6 | Create / Verify | Synchronized Student, Roadmap, Interview, and TPO UIs |
| `README.md` | 5 | Create | Hackathon submission documentation |

## Testing Strategy

1. **Automated Unit & API Tests**: `npx vitest run` (`engine.test.ts` + `api.test.ts`, 16 assertions, offline-deterministic).
2. **Static Analysis & Production Build**: `npm run lint` and `npm run build`.
3. **Live Integration & Browser QA (Phase 6)**: Exercise real `.pdf` parsing, `hybrid-ai` Gemini JSON output, and full UI workflows locally and on the deployed Vercel URL.

## Definition of Done (Overall)

- [x] Core engine, APIs, UI, tests, and `README.md` complete
- [ ] Live `.pdf` + `hybrid-ai` + browser E2E checks pass
- [ ] Public GitHub repo (`main` only, `< 10 MB`) and public Vercel URL verified
