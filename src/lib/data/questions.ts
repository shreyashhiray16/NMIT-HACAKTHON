import type { InterviewQuestion } from "../types";
import { QUESTION_BANK_PART_1 } from "./questionBankPart1";
import { QUESTION_BANK_PART_2 } from "./questionBankPart2";

const CORE_INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: "q-sde-indexing",
    roleIds: ["sde", "fullstack", "data_ml"],
    relatedSkillIds: ["sql", "dbms"],
    type: "technical",
    difficulty: "Medium",
    prompt:
      "A student-portal query filtering by (branch, semester, cgpa) takes 4.2 seconds on 500k rows. How would you diagnose and optimize it, and what trade-offs do indexes introduce?",
    expectedConcepts: [
      { label: "Execution Plan (EXPLAIN)", keywords: ["explain", "query plan", "full table scan", "seq scan"] },
      { label: "Composite Index & Column Order", keywords: ["composite index", "b-tree", "btree", "leftmost", "selectivity", "cardinality"] },
      { label: "Write Amplification Trade-off", keywords: ["write", "insert", "update", "overhead", "storage", "space"] },
      { label: "Covering / Pagination", keywords: ["covering index", "keyset", "pagination", "limit", "cache"] },
    ],
    sampleStrongOutline:
      "Start with EXPLAIN ANALYZE to confirm a sequential scan. Add a composite B-Tree index ordered by equality predicates first and range predicate last (branch, semester, cgpa). Mention that indexes speed up reads at the cost of extra disk space and slower INSERT/UPDATE writes due to index maintenance.",
  },
  {
    id: "q-sde-caching",
    roleIds: ["sde", "fullstack", "cloud_devops"],
    relatedSkillIds: ["system_design", "redis", "rest_api"],
    type: "technical",
    difficulty: "Medium",
    prompt:
      "During campus placement registration, 10,000 students hit the /drives endpoint at 9:00 AM sharp. How do you prevent database overload while keeping drive seat counts accurate?",
    expectedConcepts: [
      { label: "Caching Layer (Redis / CDN)", keywords: ["redis", "cache", "cache-aside", "ttl", "cdn"] },
      { label: "Cache Stampede / Rate Limiting", keywords: ["rate limit", "stampede", "singleflight", "lock", "debounce", "throttle"] },
      { label: "Consistency & Transactions", keywords: ["atomic", "transaction", "optimistic", "invalidation", "stale"] },
      { label: "Connection Pooling & Queues", keywords: ["pool", "queue", "async", "read replica", "load balancer"] },
    ],
    sampleStrongOutline:
      "Serve mostly-static drive metadata from Redis via cache-aside with short TTL and jitter to avoid stampede. Apply sliding-window rate limiting per user, use DB connection pooling, and handle seat registration atomically via DB transactions or optimistic locking.",
  },
  {
    id: "q-fullstack-react",
    roleIds: ["fullstack"],
    relatedSkillIds: ["react", "nextjs", "typescript"],
    type: "technical",
    difficulty: "Medium",
    prompt:
      "Your React analytics table lags whenever a user types in the search box while 1,500 rows are rendered. Walk through how you would diagnose and fix the bottleneck.",
    expectedConcepts: [
      { label: "Profiling & Re-render Analysis", keywords: ["profiler", "devtools", "re-render", "rerender", "state"] },
      { label: "Debouncing & Memoization", keywords: ["debounce", "usememo", "usecallback", "react.memo", "usedeferredvalue"] },
      { label: "Virtualization / Pagination", keywords: ["virtual", "windowing", "pagination", "server-side"] },
      { label: "Stable Keys & Reference Identity", keywords: ["key", "reference", "closure", "bundle"] },
    ],
    sampleStrongOutline:
      "Profile with React DevTools to identify wasted re-renders. Debounce or useDeferredValue on the search input, memoize derived row computations with useMemo, paginate or virtualize the list (only rendering visible DOM nodes), and ensure stable keys.",
  },
  {
    id: "q-dataml-leakage",
    roleIds: ["data_ml", "product_analyst"],
    relatedSkillIds: ["scikit_learn", "statistics", "pandas_numpy"],
    type: "technical",
    difficulty: "Medium",
    prompt:
      "Your placement-prediction classifier hits 98% accuracy in cross-validation but drops to 61% in production. What are the most likely causes and how do you fix them?",
    expectedConcepts: [
      { label: "Data Leakage", keywords: ["leakage", "leak", "target", "fit_transform", "scaler", "pipeline"] },
      { label: "Train-Test / Temporal Split", keywords: ["split", "time", "temporal", "drift", "distribution"] },
      { label: "Class Imbalance & Metric Choice", keywords: ["imbalance", "f1", "roc", "auc", "precision", "recall"] },
      { label: "Regularization & Overfitting", keywords: ["overfit", "regularization", "cross-validation", "pipeline"] },
    ],
    sampleStrongOutline:
      "First suspect data leakage (e.g., fitting scalers/imputers before train-test split or including post-outcome features like 'offer_letter_date'). Fix using sklearn Pipeline inside CV, switch to time-aware splits to mirror production, and evaluate PR-AUC/F1 instead of raw accuracy.",
  },
  {
    id: "q-devops-docker",
    roleIds: ["cloud_devops", "sde", "fullstack"],
    relatedSkillIds: ["docker", "cicd", "kubernetes"],
    type: "technical",
    difficulty: "Easy",
    prompt:
      "Your team's Node.js Docker image is 1.4 GB and takes 8 minutes to deploy in CI/CD. How do you shrink the image and speed up builds securely?",
    expectedConcepts: [
      { label: "Multi-stage Builds", keywords: ["multi-stage", "multistage", "builder", "copy --from"] },
      { label: "Slim / Alpine Base & .dockerignore", keywords: ["alpine", "slim", "distroless", "dockerignore"] },
      { label: "Layer Caching Order", keywords: ["layer", "cache", "package.json", "copy", "lockfile"] },
      { label: "Non-root Security", keywords: ["non-root", "user", "least privilege", "secrets"] },
    ],
    sampleStrongOutline:
      "Use a multi-stage Dockerfile with node:alpine or distroless final stage, add a strict .dockerignore (excluding node_modules and .git), copy package*.json before source code to preserve layer caching, prune devDependencies, and run as a non-root USER.",
  },
  {
    id: "q-analyst-abtest",
    roleIds: ["product_analyst", "data_ml"],
    relatedSkillIds: ["statistics", "product_metrics", "sql"],
    type: "technical",
    difficulty: "Medium",
    prompt:
      "After launching a new resume-upload UI, completion rate jumped 6% over 3 days with p = 0.04. Should we ship it immediately? What checks would you run first?",
    expectedConcepts: [
      { label: "Sample Size & Novelty Effect", keywords: ["sample size", "power", "novelty", "week", "seasonality", "peeking"] },
      { label: "SRM & Randomization Check", keywords: ["srm", "sample ratio", "random", "segment", "bias"] },
      { label: "Guardrail Metrics", keywords: ["guardrail", "latency", "error", "retention", "downstream"] },
      { label: "Practical Significance", keywords: ["confidence interval", "effect size", "practical", "multiple testing"] },
    ],
    sampleStrongOutline:
      "Do not ship on a 3-day peek alone: check for Sample Ratio Mismatch (SRM), wait at least a full 7–14 day weekly cycle to avoid weekday/novelty bias and peeking inflation, inspect guardrail metrics (error rates, drop-off), and verify confidence intervals.",
  },
  {
    id: "q-behav-ownership",
    roleIds: ["sde", "fullstack", "data_ml", "cloud_devops", "product_analyst"],
    relatedSkillIds: ["git", "testing"],
    type: "behavioral",
    difficulty: "Medium",
    prompt:
      "Tell me about a time a project or production demo broke close to a deadline. How did you diagnose the issue, communicate with teammates, and prevent it from happening again?",
    expectedConcepts: [
      { label: "Clear Situation & Stakes", keywords: ["deadline", "team", "project", "demo", "broke", "bug", "error"] },
      { label: "Systematic Debugging Action", keywords: ["debug", "logs", "isolated", "reproduced", "root cause", "fixed", "rolled back"] },
      { label: "Communication & Ownership", keywords: ["communicated", "updated", "teammate", "mentor", "coordinated"] },
      { label: "Quantified Result & Prevention", keywords: ["resolved", "tests", "ci", "monitoring", "prevented", "minutes", "hours", "%"] },
    ],
    sampleStrongOutline:
      "Frame with STAR: (S/T) Two hours before an evaluation demo, our API started throwing 500s. (A) I checked server logs, isolated an unhandled null field, shipped a validated fallback, and kept teammates aligned. (R) Demo succeeded on time and I added automated regression tests in CI.",
  },
  {
    id: "q-behav-tradeoff",
    roleIds: ["sde", "fullstack", "data_ml", "cloud_devops", "product_analyst"],
    relatedSkillIds: ["oop", "system_design"],
    type: "behavioral",
    difficulty: "Medium",
    prompt:
      "Describe a technical disagreement or tough architectural trade-off you made in a project. How did you evaluate options and measure the outcome?",
    expectedConcepts: [
      { label: "Problem & Competing Options", keywords: ["option", "alternative", "disagree", "trade-off", "tradeoff", "approach"] },
      { label: "Data/Evidence-Driven Decision", keywords: ["benchmark", "latency", "complexity", "cost", "prototype", "criteria"] },
      { label: "Alignment & Execution", keywords: ["discussed", "agreed", "implemented", "migrated", "documented"] },
      { label: "Measurable Outcome", keywords: ["improved", "reduced", "faster", "saved", "result", "%", "ms"] },
    ],
    sampleStrongOutline:
      "Explain two concrete options (e.g., heavy ML service vs deterministic engine + optional LLM fallback), how you benchmarked latency/reliability/cost, aligned the team around clear criteria, and quantified the result.",
  },
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  ...CORE_INTERVIEW_QUESTIONS,
  ...QUESTION_BANK_PART_1,
  ...QUESTION_BANK_PART_2,
];
