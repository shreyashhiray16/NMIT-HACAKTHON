export type SkillCategory =
  | "languages"
  | "frontend_backend"
  | "databases"
  | "cs_core"
  | "cloud_devops"
  | "data_ml";

export interface SkillResource {
  title: string;
  type: "docs" | "video" | "practice" | "project";
  url: string;
}

export interface SkillNode {
  id: string;
  name: string;
  category: SkillCategory;
  aliases: string[];
  prerequisites: string[];
  estimatedHours: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  deliverable: string;
  resources: SkillResource[];
}

export type RoleId =
  | "sde"
  | "fullstack"
  | "data_ml"
  | "cloud_devops"
  | "product_analyst";

export type SkillWeightTier = 3 | 2 | 1; // 3 = Must-Have, 2 = Core, 1 = Bonus

export interface RoleSkillRequirement {
  skillId: string;
  weight: SkillWeightTier;
}

export interface RoleBenchmark {
  id: RoleId;
  title: string;
  shortTitle: string;
  tagline: string;
  typicalMinCgpa: number;
  maxAllowedBacklogs: number;
  idealDsaLevel: number; // 1..5
  skills: RoleSkillRequirement[];
}

export type MatchEvidence = 1 | 0.5 | 0; // 1 = project/experience verified, 0.5 = listed only, 0 = missing

export interface ParsedResumeSignals {
  rawLength: number;
  verifiedSkillIds: string[];
  listedOnlySkillIds: string[];
  allDetectedSkillIds: string[];
  sectionsDetected: {
    education: boolean;
    projects: boolean;
    experience: boolean;
    skills: boolean;
    links: boolean;
  };
  projectCountEstimate: number;
  actionVerbCount: number;
  quantifiedMetricsCount: number;
  inferredCgpa: number | null;
}

export interface StudentProfileInput {
  id?: string;
  name: string;
  email?: string;
  branch: string;
  semester: number;
  cgpa: number; // 0..10 (or 0..100 normalized automatically)
  activeBacklogs: number;
  targetRole: RoleId;
  dsaLevel: number; // 1..5
  resumeText: string;
  manualSkillIds?: string[];
  mockInterviewAvg?: number | null;
}

export interface SkillEvaluationItem {
  skillId: string;
  skillName: string;
  category: SkillCategory;
  weight: SkillWeightTier;
  matchLevel: MatchEvidence;
  contributionPts: number;
  maxPts: number;
}

export type ReadinessTier =
  | "Placement-Ready"
  | "Competitive"
  | "Developing"
  | "Needs Intervention";

export type EligibilityFlag = "clear" | "cgpa_risk" | "backlog_blocked";

export interface ReadinessBreakdown {
  skillCoverageScore: number; // 0..100 (45% weight)
  projectEvidenceScore: number; // 0..100 (25% weight)
  academicStandingScore: number; // 0..100 (15% weight)
  interviewDsaScore: number; // 0..100 (15% weight)
  interviewScoreIsVerified: boolean;
}

export interface ReadinessResult {
  roleId: RoleId;
  roleTitle: string;
  totalScore: number; // 0..100
  tier: ReadinessTier;
  normalizedCgpa: number;
  eligibilityFlag: EligibilityFlag;
  breakdown: ReadinessBreakdown;
  skillEvaluations: SkillEvaluationItem[];
  strengths: string[];
  highImpactGaps: {
    skillId: string;
    skillName: string;
    weight: SkillWeightTier;
    currentMatch: MatchEvidence;
    potentialScoreGain: number;
    estimatedHours: number;
    roiScore: number;
  }[];
  resumeFeedback: string[];
  parsedSignals: ParsedResumeSignals;
}

export interface RoadmapTask {
  taskId: string;
  skillId: string;
  skillName: string;
  category: SkillCategory;
  partLabel?: string; // e.g., "Part 1/2" when split across weeks
  hoursAllocated: number;
  totalSkillHours: number;
  actionType: "learn_and_build" | "verify_with_project";
  prerequisites: string[];
  roiScore: number;
  potentialScoreGain: number;
  deliverable: string;
  resources: SkillResource[];
}

export interface RoadmapWeek {
  weekNumber: number;
  totalHours: number;
  tasks: RoadmapTask[];
  projectedScoreAfterWeek: number;
}

export type RoadmapDayPhase =
  | "Foundation & Concepts"
  | "Core Implementation"
  | "Integration & Proof"
  | "Mock & Polish";

export interface RoadmapDay {
  dayNumber: number;
  phase: RoadmapDayPhase;
  focusSkillId: string | null;
  skillName: string;
  title: string;
  actionSteps: string[];
  implementationGoal: string;
  estimatedHours: number;
  resources: SkillResource[];
}

export interface RoadmapResult {
  roleId: RoleId;
  roleTitle: string;
  baselineScore: number;
  currentScoreWithCompleted: number;
  completedSkillIds: string[];
  projectedFinalScore: number;
  totalHoursRequired: number;
  totalWeeks: number;
  weeklyHoursBudget: number;
  weeks: RoadmapWeek[];
  fifteenDayPlan: RoadmapDay[];
}

export type InterviewQuestionType = "technical" | "behavioral";

export interface InterviewQuestion {
  id: string;
  roleIds: RoleId[];
  relatedSkillIds: string[];
  type: InterviewQuestionType;
  difficulty: "Easy" | "Medium" | "Hard";
  prompt: string;
  expectedConcepts: { label: string; keywords: string[] }[];
  sampleStrongOutline: string;
}

export interface InterviewEvaluationResult {
  questionId: string;
  roleId: RoleId;
  totalScore: number; // 0..100
  rubric: {
    conceptCoverageScore: number; // 0..40
    structureStarScore: number; // 0..30
    claritySpecificityScore: number; // 0..30
  };
  matchedConcepts: string[];
  missingConcepts: string[];
  strengths: string[];
  improvements: string[];
  followUpQuestion: string;
  rewrittenTip: string;
  evaluationMode: "hybrid-ai" | "deterministic";
}

export interface PlacementDrive {
  id: string;
  companyName: string;
  roleTitle: string;
  roleId: RoleId;
  packageLpa: number;
  minCgpa: number;
  maxBacklogs: number;
  minReadiness: number;
  allowedBranches: string[];
  driveDate: string;
  location: string;
}

export type DriveMatchStatus =
  | "READY"
  | "NEAR_READY"
  | "UPSKILL_NEEDED"
  | "INELIGIBLE";

export interface StudentDriveMatch {
  driveId: string;
  companyName: string;
  roleTitle: string;
  packageLpa: number;
  status: DriveMatchStatus;
  studentReadiness: number;
  requiredReadiness: number;
  ineligibleReasons: string[];
  bridgeSkills: { skillId: string; skillName: string; gainPts: number }[];
}

export interface CohortStudentSummary {
  id: string;
  name: string;
  branch: string;
  semester: number;
  cgpa: number;
  activeBacklogs: number;
  targetRole: RoleId;
  readinessScore: number;
  tier: ReadinessTier;
  topGaps: string[];
  eligibleReadyDrivesCount: number;
  isAtRisk: boolean;
}

export interface CampusBottleneckItem {
  skillId: string;
  skillName: string;
  studentsMissingCount: number;
  nearReadyPairsUnlocked: number;
  recommendedWorkshopHours: number;
}

export interface TpoAnalyticsOverview {
  totalStudents: number;
  avgReadinessScore: number;
  placementReadyCount: number;
  atRiskCount: number;
  tierDistribution: { tier: ReadinessTier; count: number }[];
  histogramBuckets: { range: string; count: number }[];
  bottlenecks: CampusBottleneckItem[];
  drives: (PlacementDrive & {
    readyCount: number;
    nearReadyCount: number;
    upskillCount: number;
    ineligibleCount: number;
  })[];
  students: CohortStudentSummary[];
}
