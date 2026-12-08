import { ROLE_BENCHMARKS } from "../data/roles";
import { SKILL_MAP } from "../data/skills";
import type {
  EligibilityFlag,
  MatchEvidence,
  ParsedResumeSignals,
  ReadinessResult,
  ReadinessTier,
  RoleId,
  SkillEvaluationItem,
  StudentProfileInput,
} from "../types";
import { parseResumeText } from "./resumeParser";

/** Normalizes CGPA or percentage (e.g., 82 -> 8.2) onto a 0..10 scale. */
export function normalizeCgpa(rawCgpa: number): number {
  if (!Number.isFinite(rawCgpa) || rawCgpa <= 0) return 0;
  const scaled = rawCgpa > 10 && rawCgpa <= 100 ? rawCgpa / 10 : rawCgpa;
  return Number(Math.min(10, Math.max(0, scaled)).toFixed(2));
}

export function classifyReadinessTier(score: number): ReadinessTier {
  if (score >= 80) return "Placement-Ready";
  if (score >= 65) return "Competitive";
  if (score >= 45) return "Developing";
  return "Needs Intervention";
}

function buildResumeFeedback(
  parsed: ReturnType<typeof parseResumeText>,
  listedOnlyCount: number
): string[] {
  const tips: string[] = [];
  if (parsed.rawLength < 120) {
    tips.push("Resume text is very sparse. Add project descriptions, tech stack details, and measurable outcomes.");
  }
  if (!parsed.sectionsDetected.projects) {
    tips.push("Add a dedicated Projects section showing real implementation beyond coursework.");
  }
  if (parsed.quantifiedMetricsCount === 0) {
    tips.push("Include quantified impact metrics (e.g., latency reduced by 35%, 500+ users, 85% test coverage).");
  }
  if (parsed.actionVerbCount < 3) {
    tips.push("Start project bullets with strong engineering verbs (Engineered, Automated, Optimized, Deployed).");
  }
  if (listedOnlyCount > 0) {
    tips.push(
      `${listedOnlyCount} skill(s) appear only in your skills list—reference them inside project bullets to earn full verified credit.`
    );
  }
  if (!parsed.sectionsDetected.links) {
    tips.push("Include clickable GitHub, portfolio, or live demo links to strengthen recruiter verification.");
  }
  return tips;
}

/**
 * Computes an explainable multi-factor placement readiness score (0..100) for a student
 * against a target role benchmark.
 */
export function evaluateStudentReadiness(
  input: StudentProfileInput,
  preparsedSignals?: ParsedResumeSignals
): ReadinessResult {
  const role = ROLE_BENCHMARKS[input.targetRole] ?? ROLE_BENCHMARKS.sde;
  const parsed = preparsedSignals ?? parseResumeText(input.resumeText || "");

  const verifiedSet = new Set(parsed.verifiedSkillIds);
  const listedSet = new Set(parsed.listedOnlySkillIds);
  for (const manualId of input.manualSkillIds ?? []) {
    if (!verifiedSet.has(manualId)) {
      // Manual additions count as verified for interactive What-If / self-reported checks
      verifiedSet.add(manualId);
      listedSet.delete(manualId);
    }
  }

  let totalSkillWeight = 0;
  let earnedSkillWeight = 0;
  const skillEvaluations: SkillEvaluationItem[] = [];
  const roleSkillIdSet = new Set(role.skills.map((s) => s.skillId));

  for (const req of role.skills) {
    const skillNode = SKILL_MAP[req.skillId];
    if (!skillNode) continue;

    let matchLevel: MatchEvidence = 0;
    if (verifiedSet.has(req.skillId)) {
      matchLevel = 1;
    } else if (listedSet.has(req.skillId)) {
      matchLevel = 0.5;
    }

    totalSkillWeight += req.weight;
    earnedSkillWeight += req.weight * matchLevel;

    skillEvaluations.push({
      skillId: req.skillId,
      skillName: skillNode.name,
      category: skillNode.category,
      weight: req.weight,
      matchLevel,
      contributionPts: Number((req.weight * matchLevel).toFixed(2)),
      maxPts: req.weight,
    });
  }

  // 1. Skill Coverage (0..100, 45% weight)
  const skillCoverageScore =
    totalSkillWeight > 0 ? Math.round((earnedSkillWeight / totalSkillWeight) * 100) : 0;

  // 2. Project & Practical Evidence (0..100, 25% weight)
  const projectCountPts = Math.min(25, parsed.projectCountEstimate * 9 + (parsed.sectionsDetected.experience ? 7 : 0));
  const verbPts = Math.min(25, parsed.actionVerbCount * 4);
  const metricPts = Math.min(30, parsed.quantifiedMetricsCount * 10);
  const verifiedRoleSkillsCount = skillEvaluations.filter(
    (s) => s.matchLevel === 1 && roleSkillIdSet.has(s.skillId)
  ).length;
  const alignmentPts = Math.min(20, verifiedRoleSkillsCount * 4);
  const projectEvidenceScore = Math.min(
    100,
    Math.round(projectCountPts + verbPts + metricPts + alignmentPts)
  );

  // 3. Academic & Eligibility Standing (0..100, 15% weight)
  const normalizedCgpa = normalizeCgpa(input.cgpa);
  const backlogs = Math.max(0, Math.floor(input.activeBacklogs || 0));
  const rawAcademic = (normalizedCgpa / 10) * 100 - Math.min(45, backlogs * 15);
  const academicStandingScore = Math.max(0, Math.min(100, Math.round(rawAcademic)));

  let eligibilityFlag: EligibilityFlag = "clear";
  if (backlogs > role.maxAllowedBacklogs) {
    eligibilityFlag = "backlog_blocked";
  } else if (normalizedCgpa < role.typicalMinCgpa) {
    eligibilityFlag = "cgpa_risk";
  }

  // 4. Interview & DSA Readiness (0..100, 15% weight)
  const dsaClamped = Math.max(1, Math.min(5, input.dsaLevel || 1));
  const dsaScaled = (dsaClamped / 5) * 100;
  const hasVerifiedInterview =
    typeof input.mockInterviewAvg === "number" && Number.isFinite(input.mockInterviewAvg);
  const interviewDsaScore = hasVerifiedInterview
    ? Math.round(0.6 * Math.max(0, Math.min(100, input.mockInterviewAvg!)) + 0.4 * dsaScaled)
    : Math.round(dsaScaled * 0.85 + (verifiedSet.has("dsa") ? 12 : 0));

  const totalScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        0.45 * skillCoverageScore +
          0.25 * projectEvidenceScore +
          0.15 * academicStandingScore +
          0.15 * Math.min(100, interviewDsaScore)
      )
    )
  );

  const highImpactGaps = skillEvaluations
    .filter((item) => item.matchLevel < 1)
    .map((item) => {
      const node = SKILL_MAP[item.skillId];
      const missingFraction = 1 - item.matchLevel;
      const potentialScoreGain =
        totalSkillWeight > 0
          ? Number(((0.45 * 100 * item.weight * missingFraction) / totalSkillWeight).toFixed(1))
          : 0;
      const effectiveHours =
        item.matchLevel === 0.5 ? Math.max(2, Math.round(node.estimatedHours * 0.5)) : node.estimatedHours;
      const roiScore = Number((potentialScoreGain / effectiveHours).toFixed(2));
      return {
        skillId: item.skillId,
        skillName: item.skillName,
        weight: item.weight,
        currentMatch: item.matchLevel,
        potentialScoreGain,
        estimatedHours: effectiveHours,
        roiScore,
      };
    })
    .sort((a, b) => b.roiScore - a.roiScore || b.potentialScoreGain - a.potentialScoreGain);

  const strengths: string[] = [];
  const coreVerified = skillEvaluations.filter((s) => s.weight === 3 && s.matchLevel === 1);
  if (coreVerified.length > 0) {
    strengths.push(
      `Strong evidence in ${coreVerified.slice(0, 4).map((s) => s.skillName).join(", ")}`
    );
  }
  if (parsed.quantifiedMetricsCount >= 2) {
    strengths.push(`Impact-oriented resume (${parsed.quantifiedMetricsCount} quantified engineering metrics)`);
  }
  if (eligibilityFlag === "clear") {
    strengths.push(`Meets typical ${role.shortTitle} academic criteria (${normalizedCgpa} CGPA, 0 blocking backlogs)`);
  }
  if (strengths.length === 0) {
    strengths.push("Baseline profile captured—follow the prioritized roadmap to build verified project proof.");
  }

  return {
    roleId: role.id,
    roleTitle: role.title,
    totalScore,
    tier: classifyReadinessTier(totalScore),
    normalizedCgpa,
    eligibilityFlag,
    breakdown: {
      skillCoverageScore,
      projectEvidenceScore,
      academicStandingScore,
      interviewDsaScore: Math.min(100, interviewDsaScore),
      interviewScoreIsVerified: hasVerifiedInterview,
    },
    skillEvaluations,
    strengths,
    highImpactGaps,
    resumeFeedback: buildResumeFeedback(parsed, parsed.listedOnlySkillIds.length),
    parsedSignals: parsed,
  };
}

/**
 * Pure What-If simulator: recalculates readiness when the student toggles additional skills.
 */
export function simulateWhatIfScore(
  input: StudentProfileInput,
  roleId: RoleId,
  extraVerifiedSkillIds: string[]
): ReadinessResult {
  const mergedManual = Array.from(
    new Set([...(input.manualSkillIds ?? []), ...extraVerifiedSkillIds])
  );
  return evaluateStudentReadiness({
    ...input,
    targetRole: roleId,
    manualSkillIds: mergedManual,
  });
}
