# Implementation Orchestration Plan: CampusPulse AI

> Coordinates final Phase 6 verification, local git commit checkpoints, public GitHub push, and Vercel deployment from the single `nmit` repository.

## Metadata
- **Spec:** [.planning/spec.md](file:///C:/Users/LOQ/ansel/Downloads/nmit/.planning/spec.md)
- **Generated:** 2026-12-08
- **Status:** in-progress
- **Repos / worktrees in scope:** `c:/Users/LOQ/ansel/Downloads/nmit`
- **Detailed plans:** `c:/Users/LOQ/ansel/Downloads/nmit/.planning/PLAN.md`

## Repo Phase Summary

| Repo / Worktree | Detailed Plan | Relevant Phases | Notes |
|-----------------|---------------|-----------------|-------|
| `c:/Users/LOQ/ansel/Downloads/nmit` | `.planning/PLAN.md` | 1–5 (Complete), 6 (Pending) | Standalone `main` branch; currently ~550 KB excluding `node_modules`/`.next` |

## Execution Steps

### Step 1: Live Capability Verification (PDF + Hybrid AI + Browser QA)
- **Complete first:** `.planning/PLAN.md` Tasks 6.1 & 6.2
- **Can run in parallel:** Task 6.1 (API/PDF spike) and Task 6.2 (UI browser walkthrough) once dev server is started
- **Why this ordering:** Closes the lowest-confidence open assumptions (#6, #7, #9 in `assumptions.md`) before committing and using up one of the 2 allowed hackathon submission attempts.
- **Review gate:** Confirm `/api/interview` returns `evaluationMode: "hybrid-ai"` with `GEMINI_API_KEY`, real `.pdf` extracts cleanly, and browser console shows zero errors.
- **Commit checkpoint:** Create local git commit for any fixes plus `.planning/` files (`git status` must NOT show `.env.local`). Do not push yet.

### Step 2: Public GitHub Push & Compliance Audit
- **Complete first:** Step 1 Review Gate
- **Can run in parallel:** none (sequential safety gate)
- **Why this ordering:** Hackathon rules enforce **max 2 submission attempts**, **single branch only**, **PUBLIC visibility**, and **< 10 MB repo size**.
- **Review gate:** Confirm `git branch -a` lists only `main`, `.env.local` is absent from `git ls-files`, and GitHub repo size `< 10 MB`.
- **Commit checkpoint:** Push `main` to your public GitHub repository (`git push -u origin main`).

### Step 3: Vercel Production Deployment & Live Smoke Test
- **Complete first:** Step 2
- **Can run in parallel:** none
- **Why this ordering:** Production URL must be verified against live environment variables (`GEMINI_API_KEY`, optional `TURSO_DATABASE_URL`) before submitting the hackathon form.
- **Review gate:** Verify `/api/health` returns `status: "ok"`, `aiMode: "gemini"` on the `*.vercel.app` URL, and all 4 interactive pages work end-to-end.

## Suggested Review Rhythm

- Update `.planning/assumptions.md` confidence scores and `.planning/session.md` after Step 1 and Step 3.
- Never force-push or create secondary branches on the public GitHub remote.

## Completion Criteria

- [x] Phases 1–5 implemented and verified (`16/16` tests, `next build` pass)
- [ ] Step 1 live PDF, Hybrid AI, and browser QA complete
- [ ] Step 2 public GitHub repo verified (`1` branch, `< 10 MB`, zero secrets)
- [ ] Step 3 public Vercel deployment URL verified end-to-end
