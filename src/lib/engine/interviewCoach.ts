import { fetchOptionalLlmCritique } from "../ai/llmAdapter";
import { INTERVIEW_QUESTIONS } from "../data/questions";
import type { InterviewEvaluationResult, InterviewQuestion, RoleId } from "../types";

export function selectInterviewQuestion(params: {
  roleId?: RoleId;
  type?: "technical" | "behavioral" | "all";
  difficulty?: "Easy" | "Medium" | "Hard" | "all";
  excludeIds?: string[];
  random?: boolean;
}): InterviewQuestion {
  const { roleId, type = "all", difficulty = "all", excludeIds = [], random = false } = params;
  const excludeSet = new Set(excludeIds);

  let pool = INTERVIEW_QUESTIONS.filter((q) => {
    const roleMatch = !roleId || q.roleIds.includes(roleId);
    const typeMatch = type === "all" || q.type === type;
    const diffMatch = difficulty === "all" || q.difficulty === difficulty;
    return roleMatch && typeMatch && diffMatch;
  });

  if (pool.length === 0) {
    pool = INTERVIEW_QUESTIONS.filter((q) => (!roleId || q.roleIds.includes(roleId)) && (type === "all" || q.type === type));
  }
  if (pool.length === 0) {
    pool = INTERVIEW_QUESTIONS;
  }

  const unasked = pool.filter((q) => !excludeSet.has(q.id));
  const lastExcluded = excludeIds[excludeIds.length - 1];
  const candidates =
    unasked.length > 0
      ? unasked
      : pool.length > 1 && lastExcluded
        ? pool.filter((q) => q.id !== lastExcluded)
        : pool;
  if (random && candidates.length > 1) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  return candidates[0];
}

/**
 * Evaluates a candidate's mock interview answer using a deterministic concept + STAR/structure
 * + clarity rubric, returning immediately even if no external LLM is configured.
 */
export function evaluateInterviewDeterministic(params: {
  question: InterviewQuestion;
  roleId: RoleId;
  answerText: string;
}): InterviewEvaluationResult {
  const { question, roleId, answerText } = params;
  const trimmed = answerText.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // 1. Technical / Core Concept Coverage (0..40)
  const matchedConcepts: string[] = [];
  const missingConcepts: string[] = [];

  for (const concept of question.expectedConcepts) {
    const hit = concept.keywords.some((kw) => lower.includes(kw.toLowerCase()));
    if (hit) {
      matchedConcepts.push(concept.label);
    } else {
      missingConcepts.push(concept.label);
    }
  }

  const totalConcepts = Math.max(1, question.expectedConcepts.length);
  const conceptCoverageScore = Math.round((matchedConcepts.length / totalConcepts) * 40);

  // 2. Structure & STAR / Engineering Trade-off Framing (0..30)
  let structureHits = 0;
  if (question.type === "behavioral") {
    if (/\b(when|during|before|deadline|project|team|situation|context)\b/i.test(lower)) structureHits++;
    if (/\b(i\s+(?:built|led|checked|isolated|fixed|analyzed|proposed|implemented)|my\s+role|task)\b/i.test(lower)) structureHits++;
    if (/\b(result|outcome|resolved|reduced|improved|prevented|learned|so\s+that)\b/i.test(lower)) structureHits++;
  } else {
    if (/\b(first|diagnose|profile|measure|check|inspect|start)\b/i.test(lower)) structureHits++;
    if (/\b(trade-off|tradeoff|however|cost|overhead|vs|instead|alternative|complexity)\b/i.test(lower)) structureHits++;
    if (/\b(scale|latency|consistency|edge\s+case|monitor|verify|test|fallback)\b/i.test(lower)) structureHits++;
  }
  const structureStarScore = Math.min(30, structureHits * 10);

  // 3. Clarity & Specificity (0..30)
  let clarityScore = 0;
  if (wordCount >= 45 && wordCount <= 350) clarityScore += 15;
  else if (wordCount >= 20) clarityScore += 8;
  else clarityScore += 3;

  const hasConcreteNumbers = /(\b\d+%|\b\d+x\b|\b\d+\s*(ms|s|sec|min|hours|rows|req|users)\b)/i.test(lower);
  if (hasConcreteNumbers) clarityScore += 10;
  if (/[.;]\s+/.test(trimmed) || trimmed.includes("\n")) clarityScore += 5;
  const claritySpecificityScore = Math.min(30, clarityScore);

  const totalScore = Math.min(100, conceptCoverageScore + structureStarScore + claritySpecificityScore);

  const strengths: string[] = [];
  if (matchedConcepts.length > 0) {
    strengths.push(`Covered key ideas: ${matchedConcepts.slice(0, 3).join(", ")}.`);
  }
  if (structureHits >= 2) {
    strengths.push(
      question.type === "behavioral"
        ? "Clear STAR storytelling flow linking action to outcome."
        : "Structured engineering reasoning covering diagnosis and trade-offs."
    );
  }
  if (hasConcreteNumbers) {
    strengths.push("Included concrete metrics or constraints to anchor the answer.");
  }
  if (strengths.length === 0) {
    strengths.push("Attempted the prompt—expanding with concrete technical mechanisms will raise your score.");
  }

  const improvements: string[] = [];
  if (missingConcepts.length > 0) {
    improvements.push(`Address missing concepts: ${missingConcepts.slice(0, 2).join(" & ")}.`);
  }
  if (wordCount < 45) {
    improvements.push("Answer is too brief—aim for 60–180 words explaining both 'how' and 'why'.");
  }
  if (!hasConcreteNumbers) {
    improvements.push("Add measurable outcomes, latencies, or complexity bounds to make claims verifiable.");
  }
  if (improvements.length === 0) {
    improvements.push("Strong response—practice delivering it concisely in under 90 seconds aloud.");
  }

  return {
    questionId: question.id,
    roleId,
    totalScore,
    rubric: {
      conceptCoverageScore,
      structureStarScore,
      claritySpecificityScore,
    },
    matchedConcepts,
    missingConcepts,
    strengths,
    improvements,
    followUpQuestion:
      missingConcepts.length > 0
        ? `How would your approach handle ${missingConcepts[0]} under higher load or tighter constraints?`
        : "What failure mode would you monitor first after shipping this change?",
    rewrittenTip: question.sampleStrongOutline,
    evaluationMode: "deterministic",
  };
}

/**
 * Hybrid evaluator: computes deterministic rubric first, then optionally enriches
 * qualitative critique via Gemini/OpenAI if configured.
 */
export async function evaluateInterviewHybrid(params: {
  questionId: string;
  roleId: RoleId;
  answerText: string;
  skipAi?: boolean;
}): Promise<InterviewEvaluationResult> {
  const question =
    INTERVIEW_QUESTIONS.find((q) => q.id === params.questionId) ?? INTERVIEW_QUESTIONS[0];

  const base = evaluateInterviewDeterministic({
    question,
    roleId: params.roleId,
    answerText: params.answerText,
  });

  if (params.skipAi) return base;

  const aiOverlay = await fetchOptionalLlmCritique({
    question,
    answerText: params.answerText,
    deterministicScore: base.totalScore,
    missingConcepts: base.missingConcepts,
  });

  if (!aiOverlay) return base;

  return {
    ...base,
    strengths: aiOverlay.strengths,
    improvements: aiOverlay.improvements,
    followUpQuestion: aiOverlay.followUpQuestion,
    rewrittenTip: aiOverlay.rewrittenTip,
    evaluationMode: "hybrid-ai",
  };
}
