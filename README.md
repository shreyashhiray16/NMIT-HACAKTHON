# CampusPulse AI — Smart Campus Placement Readiness & TPO Intelligence Hub

> **Chosen Vertical**: Campus Environment (Student Career Readiness, Placement Preparation & Institutional Placement Automation)

---

## 1. Identified Problem

Across university campuses, both **students** and **Training & Placement Officers (TPOs)** face fragmented, guesswork-driven placement workflows:

1. **Students lack objective, role-specific readiness signals**: Generic resume checkers or chatbots offer vague feedback without distinguishing *buzzword-listed* skills from *project-verified* engineering proof, nor do they sequence what to learn next based on prerequisites and study time ROI.
2. **Placement Cells rely on static spreadsheets**: TPOs manually filter CGPA and backlog cutoffs for every company drive, spot at-risk students too late, and lack data on **which single skill workshop** would unlock eligibility for the largest number of near-ready students.

---

## 2. Proposed Solution

**CampusPulse AI** is a full-stack placement intelligence platform serving both personas from one unified engine:

- **Student Readiness & Gap Workspace (`/student`)**: Parses `.pdf` or `.txt` resumes, verifies skill evidence across project/internship sections, scores readiness (`0–100`) across 5 industry roles (`SDE`, `Full-Stack`, `Data/ML`, `Cloud/DevOps`, `Product Analyst`), provides a real-time **What-If Skill Simulator**, and matches students against live campus placement drives.
- **Adaptive DAG & ROI Roadmap (`/roadmap`)**: Automatically orders missing skills and transitive prerequisites via **Kahn's Topological Sort**, prioritizes tasks by **Readiness ROI** (`score gain ÷ study hours`), provides both **Weekly Sprints** and a concrete **15-Day Implementation Plan (Day 1–15)** checklist, and pairs every skill with official documentation/practice links plus YouTube concept tutorials.
- **Hybrid Mock Interview Coach (`/interview`)**: Evaluates technical and behavioral (STAR) answers using a deterministic concept + structure + clarity rubric, with optional Gemini/OpenAI deep critique and automatic offline fallback.
- **TPO Decision Command Center (`/tpo`)**: Visualizes cohort readiness distribution, flags at-risk students, ranks **highest-lift campus workshops**, automates candidate-to-drive matching, supports adding new drives, and exports CSV shortlists.

---

## 3. Approach & Algorithmic Logic

### 3.1 Multi-Factor Explainable Readiness Formula
Every readiness score ($R_{\text{total}} \in [0, 100]$) is computed deterministically without demographic inputs:

$$R_{\text{total}} = 0.45\,S + 0.25\,P + 0.15\,A + 0.15\,I$$

- **Skill Coverage ($S$, 45%)**: Weighted role skill match where `must_have = 3`, `core = 2`, `bonus = 1`. Skills verified inside project/experience descriptions earn `1.0` credit; listed-only keywords earn `0.5` credit.
- **Project & Metrics Depth ($P$, 25%)**: Evaluates project count, engineering action verbs, quantified impact metrics (`%`, `x`, latency, user/record scale), and role-tech alignment.
- **Academic Standing ($A$, 15%)**: Normalizes CGPA or percentage onto a `0–10` scale and applies active-backlog penalties and eligibility flags (`clear`, `cgpa_risk`, `backlog_blocked`).
- **DSA & Interview Readiness ($I$, 15%)**: Blends DSA proficiency with verified mock interview rubric scores.

### 3.2 Prerequisite DAG & ROI Sprint Scheduler
1. Expands transitive missing prerequisites from the 36-skill domain graph (`src/lib/data/skills.ts`).
2. Executes **Kahn's Topological Sort** with cycle protection so foundations (e.g., `JavaScript` → `React` → `Next.js`) always precede dependent topics.
3. Breaks zero-in-degree ties by Readiness ROI:
   $$\text{ROI}(k) = \frac{\Delta R_{\text{total}}(k) \cdot (1 + 0.2 \cdot \text{downstreamCount}(k))}{\text{effectiveHours}(k)}$$
4. Bin-packs tasks into weekly sprints without exceeding the student's `weeklyHours` slider.

### 3.3 TPO Drive Matching & Workshop Bottleneck Engine
- Enforces hard academic gates (`cgpa >= minCgpa`, `activeBacklogs <= maxBacklogs`, `branch ∈ allowedBranches`) and soft readiness tiers (`READY`, `NEAR_READY`, `UPSKILL_NEEDED`, `INELIGIBLE`).
- Ranks missing skills by how many `NEAR_READY` student-drive pairs a targeted campus workshop unlocks.

---

## 4. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router, TypeScript) | Full-stack SSR, Node.js API routes, fast Vercel deployment |
| **Styling & Charts** | Tailwind CSS v4, `@radix-ui/colors`, Lucide Icons, Custom SVG Charts | Accessible 12-step Radix light/dark scales, dark-mode FOUC guard, print-ready UI |
| **Validation & Parsing** | Zod, `unpdf`, sliding-window rate limiter | Strict schema validation, magic-byte PDF verification (`%PDF-`), abuse throttling |
| **Persistence** | SQLite (`@libsql/client` local `.data/campuspulse.db` / Vercel `/tmp/campuspulse.db`) + optional Turso | Normalized SQLite tables (`student_profiles`, `placement_drives`, `interview_attempts`, `readiness_analyses`) with WAL & atomic batch seeding |
| **AI Hybrid Layer** | 108-Question Bank + Deterministic Rubric + Optional Gemini (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.0-flash`) / OpenAI | 6s timeout + fenced-JSON recovery + automatic deterministic fallback |
| **Testing** | Vitest | Unit, API integration, SQLite CRUD, rate-limit, and SSR component verification |

---

## 5. Working Methodology & Project Structure

```text
src/
├── app/
│   ├── api/                 # Zod-validated route handlers (/analyze, /parse-resume, /roadmap, /interview, /tpo/*, /health)
│   ├── student/             # Student Readiness & What-If Simulator workspace
│   ├── roadmap/             # Adaptive DAG & ROI weekly sprint planner
│   ├── interview/           # Hybrid Mock Interview coach & rubric history
│   └── tpo/                 # TPO Command Center, drive matcher & CSV export
├── components/              # Shared Navbar, Scoring Logic modal, SVG Charts, StudentContext
└── lib/
    ├── ai/llmAdapter.ts     # Prompt-injection-safe optional Gemini/OpenAI adapter
    ├── data/                # Canonical skill graph, 5 role benchmarks, interview bank, seeded cohort
    ├── db/repository.ts     # SQLite persistence (local file / Vercel /tmp / optional Turso) with auto-seeding
    └── engine/              # Pure TypeScript intelligence algorithms & Vitest suites
```

---

## 6. Assumptions & Responsible Implementation

- **Resume Format Assumption**: PDF uploads must contain selectable text (not scanned images); `.txt`/`.md` and direct text paste are supported as universal fallbacks.
- **Fairness & Bias Mitigation**: Personal identifiers (name, email, college tier, demographics) are never factored into readiness scoring; every score point is auditable via the in-app **Scoring Logic** drawer.
- **TPO Data Protection**: Production TPO APIs require an admin session backed by `TPO_ADMIN_PASSWORD`. Without a configured password, the production TPO dashboard and APIs fail closed. Local development without the password uses the demo bypass. Student profile submission creates a new cohort record and cannot overwrite a record by supplying its ID. Do not use real student data without institutional approval and an appropriate privacy notice.
- **Zero-Key Operation**: If `TURSO_DATABASE_URL`, `GEMINI_API_KEY`, or `OPENAI_API_KEY` are omitted, the platform runs deterministically using its built-in 108-question rubric bank, local SQLite persistence, and seeded 16-student / 5-drive campus dataset.

---

## 7. Local Development & Deployment

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy environment template
cp .env.example .env.local

# 3. Run unit & API integration tests
npx vitest run

# 4. Run production build check
npm run lint && npm run build

# 5. Start local server
npm run dev
```

Deploy directly to **Vercel** from the single `main` branch. Before enabling the production TPO dashboard, set `TPO_ADMIN_PASSWORD` to a unique secret of at least 24 characters in deployment settings. Keep it out of source control and share it with authorized judges separately. On other hosting providers, configure the trusted reverse proxy to overwrite `x-real-ip`; do not pass through a client-supplied value. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for durable cloud database persistence; without Turso, Vercel's `/tmp` SQLite database is ephemeral. `GEMINI_API_KEY` and `OPENAI_API_KEY` are optional and enable enhanced interview feedback.
