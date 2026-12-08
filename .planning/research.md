# Research: CampusPulse AI

> **Project:** campuspulse-ai
> **Started:** 2026-12-08
> **Last Updated:** 2026-12-08

## Research Questions

1. How do we isolate this repository from parent Windows user-folder git tracking?
2. Which Gemini model endpoint works with newly issued API keys in late 2026?
3. How do we keep repository size far under 10 MB while supporting PDF resume parsing and charts?
4. How do we guarantee zero crashes on Vercel serverless without mandatory external DB setup?

## Findings

### 1. Workspace Git Isolation
Running `git status` inside `c:\Users\LOQ\ansel\Downloads\nmit` initially resolved to a parent repository at `C:\Users\LOQ\.git`. Initializing an independent repository via `git init -b main` inside `nmit/` isolates tracked files completely.
- **Note**: Sandbox file locking denied `.git/index.lock` writes during `git add -A`, whereas read-only `git status` and `git check-ignore` succeeded; commits should be run from the user's normal terminal.

### 2. Live Gemini API Model Availability Spike
Testing the user-provided `GEMINI_API_KEY` (`AQ.Ab8...`) directly against `generativelanguage.googleapis.com/v1beta/models/*:generateContent`:
- `gemini-2.0-flash` -> `404` ("no longer available")
- `gemini-2.5-flash` -> `404` ("no longer available to new users")
- `gemini-3.5-flash-lite` -> **`200 OK`**
- `gemini-3.8-flash` -> valid model endpoint (experienced transient `503` spike during probe)
- **Impact**: Updated `src/lib/ai/llmAdapter.ts` to try `gemini-3.5-flash-lite` first, then `gemini-3.8-flash`, wrapped in `Promise.race` + `AbortController` (`6000ms` cap).

### 3. Bundle & Repository Size Optimization
- Replaced `recharts` with custom accessible SVG charts (`src/components/Charts.tsx`), avoiding React 19 peer dependency conflicts and extra bundle weight.
- Used `unpdf` (`^0.12.1`) for Node.js serverless PDF extraction without native binaries.
- Measured total project source + `package-lock.json` size (excluding `node_modules`, `.next`, `.git`): **522.19 KB** (< 6% of the 10 MB cap).

### 4. Test Isolation with `.env.local`
Vitest automatically loads `.env.local`. When `GEMINI_API_KEY` is present locally and outbound network is blocked in sandboxed runs, `POST /api/interview` tests must clear `process.env.GEMINI_API_KEY` and `process.env.OPENAI_API_KEY` in `beforeAll` so integration tests remain deterministic and offline-safe.

## Key Takeaways

1. Always verify external LLM model slugs with a live spike; deprecated model names cause silent fallback.
2. Pure deterministic engines + optional AI overlays eliminate single points of failure during hackathon judging.
3. Custom SVG visualizations keep First Load JS small (`103–123 kB` across all routes).

## Impact on Spec

- Phase 3 updated `llmAdapter.ts` to `gemini-3.5-flash-lite` -> `gemini-3.8-flash` with `Promise.race` timeout.
- Phase 5 added env cleanup in `src/app/api/api.test.ts` for offline test determinism.
- Phase 6 explicitly tracks browser E2E QA, git commit/push outside sandbox, and Vercel deployment verification.
