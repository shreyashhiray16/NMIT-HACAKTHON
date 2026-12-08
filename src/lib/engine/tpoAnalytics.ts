import { SKILL_MAP } from "../data/skills";
import type {
  CampusBottleneckItem,
  CohortStudentSummary,
  PlacementDrive,
  ReadinessResult,
  ReadinessTier,
  StudentDriveMatch,
  StudentProfileInput,
  TpoAnalyticsOverview,
} from "../types";
import { evaluateStudentReadiness, normalizeCgpa } from "./readinessScorer";

/**
 * Evaluates a single student against a single placement drive using hard academic
 * gates and soft readiness thresholds.
 */
export function matchStudentToDrive(
  student: StudentProfileInput,
  readiness: ReadinessResult,
  drive: PlacementDrive
): StudentDriveMatch {
  const cgpa = normalizeCgpa(student.cgpa);
  const backlogs = Math.max(0, Math.floor(student.activeBacklogs || 0));
  const ineligibleReasons: string[] = [];

  if (cgpa < drive.minCgpa) {
    ineligibleReasons.push(`CGPA ${cgpa} < ${drive.minCgpa} cutoff`);
  }
  if (backlogs > drive.maxBacklogs) {
    ineligibleReasons.push(`${backlogs} active backlog(s) > max ${drive.maxBacklogs}`);
  }
  if (!drive.allowedBranches.includes(student.branch)) {
    ineligibleReasons.push(`Branch ${student.branch} not in [${drive.allowedBranches.join(", ")}]`);
  }

  const roleReadiness =
    readiness.roleId === drive.roleId
      ? readiness
      : evaluateStudentReadiness({ ...student, targetRole: drive.roleId }, readiness.parsedSignals);

  const bridgeSkills = roleReadiness.highImpactGaps
    .slice(0, 3)
    .map((g) => ({ skillId: g.skillId, skillName: g.skillName, gainPts: g.potentialScoreGain }));

  let status: StudentDriveMatch["status"];
  if (ineligibleReasons.length > 0) {
    status = "INELIGIBLE";
  } else if (roleReadiness.totalScore >= drive.minReadiness) {
    status = "READY";
  } else if (roleReadiness.totalScore >= drive.minReadiness - 15) {
    status = "NEAR_READY";
  } else {
    status = "UPSKILL_NEEDED";
  }

  return {
    driveId: drive.id,
    companyName: drive.companyName,
    roleTitle: drive.roleTitle,
    packageLpa: drive.packageLpa,
    status,
    studentReadiness: roleReadiness.totalScore,
    requiredReadiness: drive.minReadiness,
    ineligibleReasons,
    bridgeSkills,
  };
}

/**
 * Computes institutional TPO analytics: cohort distribution, at-risk detection,
 * drive readiness matrices, and highest-impact campus workshop bottlenecks.
 */
export function computeTpoOverview(
  students: StudentProfileInput[],
  drives: PlacementDrive[],
  branchFilter?: string
): TpoAnalyticsOverview {
  const filteredStudents =
    branchFilter && branchFilter !== "ALL"
      ? students.filter((s) => s.branch === branchFilter)
      : students;

  const tierCounts: Record<ReadinessTier, number> = {
    "Placement-Ready": 0,
    Competitive: 0,
    Developing: 0,
    "Needs Intervention": 0,
  };

  const buckets = [
    { range: "0–39", min: 0, max: 39, count: 0 },
    { range: "40–54", min: 40, max: 54, count: 0 },
    { range: "55–69", min: 55, max: 69, count: 0 },
    { range: "70–84", min: 70, max: 84, count: 0 },
    { range: "85–100", min: 85, max: 100, count: 0 },
  ];

  const skillMissingSetCounts = new Map<string, Set<string>>();
  const skillUnlockPairs = new Map<string, number>();

  const driveStats = new Map<
    string,
    { readyCount: number; nearReadyCount: number; upskillCount: number; ineligibleCount: number }
  >();
  for (const drive of drives) {
    driveStats.set(drive.id, {
      readyCount: 0,
      nearReadyCount: 0,
      upskillCount: 0,
      ineligibleCount: 0,
    });
  }

  const summaries: CohortStudentSummary[] = [];
  let sumScores = 0;

  for (let idx = 0; idx < filteredStudents.length; idx++) {
    const stu = filteredStudents[idx];
    const stuId = stu.id || `stu-${idx + 1}`;
    const readiness = evaluateStudentReadiness(stu);
    sumScores += readiness.totalScore;
    tierCounts[readiness.tier] += 1;

    for (const b of buckets) {
      if (readiness.totalScore >= b.min && readiness.totalScore <= b.max) {
        b.count += 1;
        break;
      }
    }

    for (const gap of readiness.highImpactGaps) {
      if (!skillMissingSetCounts.has(gap.skillId)) {
        skillMissingSetCounts.set(gap.skillId, new Set());
      }
      skillMissingSetCounts.get(gap.skillId)!.add(stuId);
    }

    let eligibleReadyDrivesCount = 0;
    for (const drive of drives) {
      const match = matchStudentToDrive(stu, readiness, drive);
      const stat = driveStats.get(drive.id)!;

      if (match.status === "READY") {
        stat.readyCount += 1;
        eligibleReadyDrivesCount += 1;
      } else if (match.status === "NEAR_READY") {
        stat.nearReadyCount += 1;
        for (const bridge of match.bridgeSkills.slice(0, 2)) {
          skillUnlockPairs.set(bridge.skillId, (skillUnlockPairs.get(bridge.skillId) ?? 0) + 1);
        }
      } else if (match.status === "UPSKILL_NEEDED") {
        stat.upskillCount += 1;
      } else {
        stat.ineligibleCount += 1;
      }
    }

    const isAtRisk = readiness.totalScore < 50 || stu.activeBacklogs > 0;
    summaries.push({
      id: stuId,
      name: stu.name,
      branch: stu.branch,
      semester: stu.semester,
      cgpa: readiness.normalizedCgpa,
      activeBacklogs: stu.activeBacklogs,
      targetRole: stu.targetRole,
      readinessScore: readiness.totalScore,
      tier: readiness.tier,
      topGaps: readiness.highImpactGaps.slice(0, 3).map((g) => g.skillName),
      eligibleReadyDrivesCount,
      isAtRisk,
    });
  }

  const bottlenecks: CampusBottleneckItem[] = Array.from(skillMissingSetCounts.entries())
    .map(([skillId, stuSet]) => {
      const node = SKILL_MAP[skillId];
      return {
        skillId,
        skillName: node?.name ?? skillId,
        studentsMissingCount: stuSet.size,
        nearReadyPairsUnlocked: skillUnlockPairs.get(skillId) ?? 0,
        recommendedWorkshopHours: Math.min(12, Math.max(4, Math.round((node?.estimatedHours ?? 8) * 0.6))),
      };
    })
    .sort(
      (a, b) =>
        b.nearReadyPairsUnlocked - a.nearReadyPairsUnlocked ||
        b.studentsMissingCount - a.studentsMissingCount
    )
    .slice(0, 6);

  const totalStudents = filteredStudents.length;

  return {
    totalStudents,
    avgReadinessScore: totalStudents > 0 ? Math.round(sumScores / totalStudents) : 0,
    placementReadyCount: tierCounts["Placement-Ready"] + tierCounts.Competitive,
    atRiskCount: summaries.filter((s) => s.isAtRisk).length,
    tierDistribution: (Object.keys(tierCounts) as ReadinessTier[]).map((tier) => ({
      tier,
      count: tierCounts[tier],
    })),
    histogramBuckets: buckets.map(({ range, count }) => ({ range, count })),
    bottlenecks,
    drives: drives.map((d) => ({ ...d, ...driveStats.get(d.id)! })),
    students: summaries.sort((a, b) => b.readinessScore - a.readinessScore),
  };
}
