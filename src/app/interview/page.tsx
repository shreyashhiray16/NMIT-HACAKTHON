"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Loader2,
  MessageSquareCode,
  RefreshCw,
  Send,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { HorizontalBarList } from "@/components/Charts";
import { useStudentContext } from "@/components/StudentContext";
import { ROLE_LIST } from "@/lib/data/roles";
import type { InterviewEvaluationResult, InterviewQuestion, RoleId } from "@/lib/types";

export default function MockInterviewPage() {
  const {
    hydrated,
    profile,
    interviewHistory,
    addInterviewAttempt,
    askedQuestionIds,
    recordAskedQuestion,
  } = useStudentContext();

  const [roleId, setRoleId] = useState<RoleId>(profile.targetRole);
  const [questionType, setQuestionType] = useState<"all" | "technical" | "behavioral">("all");
  const [difficulty, setDifficulty] = useState<"all" | "Easy" | "Medium" | "Hard">("all");
  const [poolInfo, setPoolInfo] = useState<{ poolCount: number; totalBankCount: number }>({
    poolCount: 0,
    totalBankCount: 108,
  });
  const [question, setQuestion] = useState<InterviewQuestion | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [loadingQ, setLoadingQ] = useState(true);
  const [evaluation, setEvaluation] = useState<InterviewEvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const syncedRoleRef = useRef(false);

  const askedQuestionIdsRef = useRef(askedQuestionIds);
  askedQuestionIdsRef.current = askedQuestionIds;

  useEffect(() => {
    if (hydrated && !syncedRoleRef.current) {
      syncedRoleRef.current = true;
      setRoleId(profile.targetRole);
    }
  }, [hydrated, profile.targetRole]);

  const loadQuestion = useCallback(
    async (excludeList: string[], random = false) => {
      setLoadingQ(true);
      setEvaluation(null);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          role: roleId,
          type: questionType,
          difficulty,
          exclude: excludeList.join(","),
          random: random ? "true" : "false",
        });
        const res = await fetch(`/api/interview?${params.toString()}`);
        const data = await res.json();
        if (!res.ok || !data?.question) {
          setErrorMsg(data?.error || "Unable to load mock interview question.");
          return;
        }
        setQuestion(data.question);
        recordAskedQuestion(data.question.id);
        setPoolInfo({
          poolCount: data.poolCount ?? 0,
          totalBankCount: data.totalBankCount ?? 108,
        });
      } catch {
        setErrorMsg("Network error while loading mock interview question.");
      } finally {
        setLoadingQ(false);
      }
    },
    [roleId, questionType, difficulty, recordAskedQuestion]
  );

  useEffect(() => {
    if (!hydrated) return;
    const currentAsked = askedQuestionIdsRef.current;
    void loadQuestion(currentAsked, currentAsked.length === 0);
  }, [hydrated, loadQuestion]);

  const wordCount = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;

  const handleEvaluate = async () => {
    if (!question) return;
    if (answerText.trim().length < 10) {
      setErrorMsg("Please write at least 10 characters before submitting your response.");
      setTimeout(() => errorAlertRef.current?.focus(), 20);
      return;
    }

    setEvaluating(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: profile.id || profile.name,
          questionId: question.id,
          roleId,
          answerText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Evaluation failed.");
        setTimeout(() => errorAlertRef.current?.focus(), 20);
        return;
      }
      setEvaluation(data.evaluation);
      addInterviewAttempt({
        id: `${question.id}-${Date.now()}`,
        prompt: question.prompt,
        evaluation: data.evaluation,
        createdAt: new Date().toLocaleTimeString(),
      });
    } catch {
      setErrorMsg("Network error submitting answer.");
      setTimeout(() => errorAlertRef.current?.focus(), 20);
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = (random = false) => {
    const nextExclude = question ? [...askedQuestionIds, question.id] : askedQuestionIds;
    setAnswerText("");
    void loadQuestion(nextExclude, random);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--slate-12)] sm:text-3xl">
            Hybrid Mock Interview Coach
          </h1>
          <p className="text-sm text-[var(--slate-11)]">
            {poolInfo.totalBankCount}-question bank ({poolInfo.poolCount} matching filters). Scores
            feed directly into your Readiness Index.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter interview role"
            value={roleId}
            onChange={(e) => setRoleId(e.target.value as RoleId)}
            className="rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
          >
            {ROLE_LIST.map((r) => (
              <option key={r.id} value={r.id}>
                {r.shortTitle}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter question type"
            value={questionType}
            onChange={(e) =>
              setQuestionType(e.target.value as "all" | "technical" | "behavioral")
            }
            className="rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
          >
            <option value="all">All Types</option>
            <option value="technical">Technical</option>
            <option value="behavioral">Behavioral (STAR)</option>
          </select>

          <select
            aria-label="Filter question difficulty"
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as "all" | "Easy" | "Medium" | "Hard")
            }
            className="rounded-lg border border-[var(--slate-6)] bg-[var(--slate-1)] px-3 py-2 text-sm text-[var(--slate-12)]"
          >
            <option value="all">All Levels</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="surface-card space-y-4 rounded-2xl p-5 lg:col-span-7">
          {loadingQ ? (
            <div className="flex h-44 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--indigo-9)]" aria-label="Loading question" />
            </div>
          ) : !question ? (
            <div className="space-y-3 rounded-xl border border-[var(--red-6)] bg-[var(--red-3)] p-5 text-center text-sm text-[var(--red-11)]">
              <AlertTriangle className="mx-auto h-6 w-6" aria-hidden="true" />
              <p className="font-semibold">
                {errorMsg || "Could not load a question from the interview bank."}
              </p>
              <button
                type="button"
                onClick={() => void loadQuestion([], true)}
                className="radix-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-metric rounded-full border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2.5 py-0.5 text-xs font-bold uppercase text-[var(--indigo-11)]">
                    {question.type}
                  </span>
                  <span className="font-mono-metric rounded-full border border-[var(--amber-6)] bg-[var(--amber-3)] px-2.5 py-0.5 text-xs font-semibold text-[var(--amber-11)]">
                    {question.difficulty}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleNextQuestion(true)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[var(--amber-11)] transition-colors hover:bg-[var(--amber-3)]"
                  >
                    <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Shuffle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextQuestion(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-[var(--indigo-11)] transition-colors hover:bg-[var(--indigo-3)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Next Question</span>
                  </button>
                </div>
              </div>

              <h2 className="text-lg font-bold leading-snug text-[var(--slate-12)]">
                {question.prompt}
              </h2>

              {errorMsg && (
                <div
                  ref={errorAlertRef}
                  role="alert"
                  tabIndex={-1}
                  className="flex items-center gap-2 rounded-xl border border-[var(--red-6)] bg-[var(--red-3)] px-3 py-2 text-xs font-semibold text-[var(--red-11)]"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--slate-11)]">
                  <label htmlFor="interview-answer" className="font-semibold text-[var(--slate-12)]">
                    Your Response
                  </label>
                  <span className="font-mono-metric tabular-nums">
                    {wordCount} words{" "}
                    <span className={wordCount >= 45 ? "text-[var(--jade-11)]" : "text-[var(--amber-11)]"}>
                      (Target: 60–220)
                    </span>
                  </span>
                </div>
                <textarea
                  id="interview-answer"
                  rows={8}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Structure your response clearly: explain mechanisms, trade-offs, or STAR situation/action/quantified outcome..."
                  className="w-full rounded-xl border border-[var(--slate-6)] bg-[var(--slate-1)] p-3.5 text-sm leading-relaxed text-[var(--slate-12)]"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleEvaluate()}
                disabled={evaluating}
                className="radix-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {evaluating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Evaluate Response</span>
              </button>
            </>
          )}
        </section>

        <section className="space-y-4 lg:col-span-5">
          {evaluation ? (
            <div className="surface-card space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono-metric text-[11px] font-bold uppercase tracking-wider text-[var(--slate-11)]">
                    Interview Score
                  </span>
                  <div className="font-mono-metric text-3xl font-bold tabular-nums text-[var(--indigo-11)]">
                    {evaluation.totalScore} / 100
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--indigo-6)] bg-[var(--indigo-3)] px-2.5 py-1 text-[11px] font-semibold text-[var(--indigo-11)]">
                  {evaluation.evaluationMode === "hybrid-ai" ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[var(--amber-9)]" aria-hidden="true" />
                      <span>Hybrid AI + Rubric</span>
                    </>
                  ) : (
                    <>
                      <Cpu className="h-3.5 w-3.5 text-[var(--jade-9)]" aria-hidden="true" />
                      <span>Deterministic Rubric</span>
                    </>
                  )}
                </span>
              </div>

              <HorizontalBarList
                items={[
                  {
                    label: "Concept Coverage",
                    value: evaluation.rubric.conceptCoverageScore,
                    max: 40,
                    colorVar: "var(--indigo-9)",
                  },
                  {
                    label: "Structure / STAR",
                    value: evaluation.rubric.structureStarScore,
                    max: 30,
                    colorVar: "var(--jade-9)",
                  },
                  {
                    label: "Clarity & Metrics",
                    value: evaluation.rubric.claritySpecificityScore,
                    max: 30,
                    colorVar: "var(--amber-9)",
                  },
                ]}
              />

              <div className="space-y-2.5 text-xs">
                <div>
                  <strong className="text-[var(--jade-11)]">Strengths:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[var(--slate-11)]">
                    {evaluation.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <strong className="text-[var(--amber-11)]">To Improve:</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[var(--slate-11)]">
                    {evaluation.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="surface-subtle rounded-xl p-3 text-[var(--slate-12)]">
                  <strong>Likely Follow-up:</strong> {evaluation.followUpQuestion}
                </div>

                <div className="rounded-xl border border-[var(--indigo-6)] bg-[var(--indigo-3)] p-3 text-[var(--indigo-12)]">
                  <strong>Reference Strong Outline:</strong> {evaluation.rewrittenTip}
                </div>
              </div>
            </div>
          ) : (
            <div className="surface-card rounded-2xl border-dashed p-6 text-center">
              <MessageSquareCode className="mx-auto h-8 w-8 text-[var(--indigo-11)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-[var(--slate-12)]">
                Submit an answer to view rubric breakdown
              </p>
              <p className="mt-1 text-xs text-[var(--slate-11)]">
                Scores concept coverage, STAR structure, quantified specificity, and follow-up readiness.
              </p>
            </div>
          )}

          {interviewHistory.length > 0 && (
            <div className="surface-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[var(--slate-12)]">
                Session History ({interviewHistory.length})
              </h3>
              <div className="mt-2.5 space-y-2">
                {interviewHistory.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="surface-subtle flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[var(--slate-11)]">{item.prompt}</span>
                    <span className="font-mono-metric inline-flex shrink-0 items-center gap-1 font-bold tabular-nums text-[var(--indigo-11)]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--jade-9)]" aria-hidden="true" />
                      <span>{item.evaluation.totalScore}/100</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
