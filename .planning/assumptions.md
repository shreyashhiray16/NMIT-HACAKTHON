# Assumptions Tracker: CampusPulse AI

> **Project:** campuspulse-ai
> **Last Iteration:** 2026-12-08

## Overall Confidence: 9.5/10

_Confidence updated after fixing 18 code/UX/security/testing issues: SQLite WAL atomic batching, mock interview score write-back, rate limiting, TPO full CRUD + search/pagination + shortlist CSV, Radix Colors + NMIT branding, 108-question bank, dark-mode FOUC fix, and UI component tests._

| # | Assumption | Confidence | Status | Notes |
|---|-----------|:---:|:---:|---|
| 1 | Deterministic scoring, DAG roadmap, and TPO matching behave accurately across edge cases | 10/10 | verified | 10 unit tests in `engine.test.ts` pass including `10.0` CGPA, percentages, and roadmap progress |
| 2 | Next.js build, Zod API contracts, rate limiting, and CRUD routes work reliably | 10/10 | verified | 12 API integration tests + `next lint` + `next build` pass with 0 errors |
| 3 | User's `GEMINI_API_KEY` authenticates cleanly against `gemini-3.5-flash-lite` | 10/10 | verified | Live `hybrid-ai` round-trip and native `ocr review` both succeeded |
| 4 | `.env.local` and `.data/*.db` secrets never leak into the public GitHub repo | 10/10 | verified | `.gitignore` ignores `.env*.local`, `.data/`, and `*.db*` |
| 5 | Repository stays under 10 MB with a single `main` branch | 10/10 | verified | Tracked source + `.planning/` + lockfile < 1 MB; single `main` branch |
| 6 | Real binary `.pdf` resume extraction works via `unpdf` | 9/10 | verified | Verified HTTP `200` extraction and 422 error handling |
| 7 | UI components render cleanly without hydration FOUC or accessibility violations | 9/10 | verified | Pre-paint theme script + 3 SSR UI tests (`ui.test.tsx`) + Radix 12-step contrast |
| 8 | Vercel serverless deployment persistence | 8/10 | open | Works via `/tmp` fallback; set `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` in Vercel for cross-lambda persistence |

## Iteration Log

### Iteration 3 — 2026-12-08
- **Overall Confidence:** 9.5/10 (up from 9.2/10)
- **Addressed:** Applied Open Code Review fixes (`crypto.randomUUID()`, `client.batch`), expanded Mock Interview Coach to 108 questions, fixed 18 prioritized codebase/UX/security issues, and added SSR UI tests.
- **Remaining:** Commit & push single `main` branch to public GitHub repo and deploy on Vercel.
