import { ROLE_BENCHMARKS } from "../data/roles";
import { SKILL_MAP } from "../data/skills";
import type {
  ReadinessResult,
  RoadmapDay,
  RoadmapDayPhase,
  RoadmapResult,
  RoadmapTask,
  RoadmapWeek,
  RoleBenchmark,
  RoleId,
  SkillNode,
  SkillResource,
} from "../types";

interface GapPlanNode {
  skillId: string;
  effectiveHours: number;
  actionType: "learn_and_build" | "verify_with_project";
  potentialScoreGain: number;
  roiScore: number;
  prerequisites: string[];
}

/**
 * Generates a prerequisite-safe, ROI-prioritized weekly learning & build roadmap
 * using Kahn's topological sort and weekly hour bin-packing.
 */
export function generateAdaptiveRoadmap(params: {
  readiness: ReadinessResult;
  roleId?: RoleId;
  weeklyHoursBudget?: number;
  completedTaskIds?: string[];
}): RoadmapResult {
  const roleId = params.roleId ?? params.readiness.roleId;
  const role = ROLE_BENCHMARKS[roleId] ?? ROLE_BENCHMARKS.sde;
  const weeklyHoursBudget = Math.max(4, Math.min(35, Math.round(params.weeklyHoursBudget ?? 10)));

  const matchMap = new Map<string, number>();
  for (const ev of params.readiness.skillEvaluations) {
    matchMap.set(ev.skillId, ev.matchLevel);
  }
  for (const id of params.readiness.parsedSignals.verifiedSkillIds) {
    matchMap.set(id, 1);
  }
  for (const id of params.readiness.parsedSignals.listedOnlySkillIds) {
    if (!matchMap.has(id)) matchMap.set(id, 0.5);
  }

  const gapGainMap = new Map<string, number>();
  for (const gap of params.readiness.highImpactGaps) {
    gapGainMap.set(gap.skillId, gap.potentialScoreGain);
  }

  // 1. Expand closure over missing prerequisites
  const requiredGapIds = new Set<string>();
  const queue: string[] = params.readiness.highImpactGaps.map((g) => g.skillId);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (requiredGapIds.has(currentId)) continue;
    const node = SKILL_MAP[currentId];
    if (!node) continue;

    const currentMatch = matchMap.get(currentId) ?? 0;
    if (currentMatch < 1) {
      requiredGapIds.add(currentId);
      for (const prereqId of node.prerequisites) {
        const prereqMatch = matchMap.get(prereqId) ?? 0;
        if (prereqMatch < 1 && !requiredGapIds.has(prereqId)) {
          queue.push(prereqId);
        }
      }
    }
  }

  // 2. Build induced DAG & compute downstream unlock counts
  const gapNodes = new Map<string, GapPlanNode>();
  const dependents = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const skillId of requiredGapIds) {
    dependents.set(skillId, []);
    inDegree.set(skillId, 0);
  }

  for (const skillId of requiredGapIds) {
    const node = SKILL_MAP[skillId];
    const activePrereqs = node.prerequisites.filter((p) => requiredGapIds.has(p));
    inDegree.set(skillId, activePrereqs.length);
    for (const prereqId of activePrereqs) {
      dependents.get(prereqId)!.push(skillId);
    }
  }

  for (const skillId of requiredGapIds) {
    const node = SKILL_MAP[skillId];
    const matchLevel = matchMap.get(skillId) ?? 0;
    const effectiveHours =
      matchLevel === 0.5 ? Math.max(2, Math.round(node.estimatedHours * 0.5)) : node.estimatedHours;
    const gain = gapGainMap.get(skillId) ?? 1.2;
    const unlocksCount = dependents.get(skillId)?.length ?? 0;
    const roiScore = Number(((gain * (1 + 0.2 * unlocksCount)) / effectiveHours).toFixed(2));

    gapNodes.set(skillId, {
      skillId,
      effectiveHours,
      actionType: matchLevel === 0.5 ? "verify_with_project" : "learn_and_build",
      potentialScoreGain: gain,
      roiScore,
      prerequisites: node.prerequisites.filter((p) => requiredGapIds.has(p)),
    });
  }

  // 3. Kahn's Topological Sort with ROI priority tie-breaking + cycle guard
  const orderedNodes: GapPlanNode[] = [];
  const available: string[] = Array.from(requiredGapIds).filter((id) => (inDegree.get(id) ?? 0) === 0);

  while (orderedNodes.length < requiredGapIds.size) {
    if (available.length === 0) {
      // Defensive cycle guard: pick highest-ROI remaining unvisited node
      const remaining = Array.from(requiredGapIds).filter(
        (id) => !orderedNodes.some((o) => o.skillId === id)
      );
      if (remaining.length === 0) break;
      remaining.sort((a, b) => (gapNodes.get(b)!.roiScore - gapNodes.get(a)!.roiScore));
      available.push(remaining[0]);
    }

    available.sort((a, b) => gapNodes.get(b)!.roiScore - gapNodes.get(a)!.roiScore);
    const nextId = available.shift()!;
    const planNode = gapNodes.get(nextId)!;
    orderedNodes.push(planNode);

    for (const depId of dependents.get(nextId) ?? []) {
      const nextDeg = (inDegree.get(depId) ?? 1) - 1;
      inDegree.set(depId, nextDeg);
      if (nextDeg === 0) {
        available.push(depId);
      }
    }
  }

  // 4. Bin-pack ordered tasks into weekly sprints respecting weeklyHoursBudget
  const weeks: RoadmapWeek[] = [];
  let currentWeekTasks: RoadmapTask[] = [];
  let currentWeekHours = 0;
  let runningProjectedScore = params.readiness.totalScore;
  let totalHoursRequired = 0;

  const flushWeek = () => {
    if (currentWeekTasks.length === 0) return;
    weeks.push({
      weekNumber: weeks.length + 1,
      totalHours: currentWeekHours,
      tasks: currentWeekTasks,
      projectedScoreAfterWeek: Math.min(98, Math.round(runningProjectedScore)),
    });
    currentWeekTasks = [];
    currentWeekHours = 0;
  };

  for (const item of orderedNodes) {
    const skill = SKILL_MAP[item.skillId];
    totalHoursRequired += item.effectiveHours;

    let remainingHours = item.effectiveHours;
    const totalParts = Math.ceil(
      remainingHours > weeklyHoursBudget ? remainingHours / weeklyHoursBudget : 1
    );
    let partIdx = 1;

    while (remainingHours > 0) {
      const room = weeklyHoursBudget - currentWeekHours;
      if (room <= 0) {
        flushWeek();
        continue;
      }

      const slice = Math.min(remainingHours, room);
      const isSplit = item.effectiveHours > weeklyHoursBudget || slice < remainingHours || partIdx > 1;
      const proportionalGain = Number(
        ((item.potentialScoreGain * slice) / item.effectiveHours).toFixed(1)
      );

      runningProjectedScore = Math.min(98, runningProjectedScore + proportionalGain);

      currentWeekTasks.push({
        taskId: `${item.skillId}-p${partIdx}`,
        skillId: item.skillId,
        skillName: skill.name,
        category: skill.category,
        partLabel: isSplit ? `Part ${partIdx}/${Math.max(partIdx, totalParts)}` : undefined,
        hoursAllocated: slice,
        totalSkillHours: item.effectiveHours,
        actionType: item.actionType,
        prerequisites: item.prerequisites.map((p) => SKILL_MAP[p]?.name ?? p),
        roiScore: item.roiScore,
        potentialScoreGain: proportionalGain,
        deliverable: skill.deliverable,
        resources: skill.resources,
      });

      currentWeekHours += slice;
      remainingHours -= slice;
      partIdx += 1;

      if (currentWeekHours >= weeklyHoursBudget) {
        flushWeek();
      }
    }
  }
  flushWeek();

  const completedSet = new Set(params.completedTaskIds ?? []);
  const completedSkillIds = Array.from(
    new Set(
      weeks
        .flatMap((w) => w.tasks)
        .filter((t) => completedSet.has(t.taskId))
        .map((t) => t.skillId)
    )
  );
  const completedGain = weeks
    .flatMap((w) => w.tasks)
    .filter((t) => completedSet.has(t.taskId))
    .reduce((acc, t) => acc + t.potentialScoreGain, 0);

  const fifteenDayPlan = buildFifteenDayPlan({
    orderedNodes,
    role,
    weeklyHoursBudget,
  });

  return {
    roleId,
    roleTitle: role.title,
    baselineScore: params.readiness.totalScore,
    currentScoreWithCompleted: Math.min(98, Math.round(params.readiness.totalScore + completedGain)),
    completedSkillIds,
    projectedFinalScore:
      weeks.length > 0 ? weeks[weeks.length - 1].projectedScoreAfterWeek : params.readiness.totalScore,
    totalHoursRequired,
    totalWeeks: weeks.length,
    weeklyHoursBudget,
    weeks,
    fifteenDayPlan,
  };
}

function buildFifteenDayPlan(params: {
  orderedNodes: GapPlanNode[];
  role: RoleBenchmark;
  weeklyHoursBudget: number;
}): RoadmapDay[] {
  const dailyBudgetHours = Number(Math.max(1.5, Math.min(4.5, params.weeklyHoursBudget / 5)).toFixed(1));
  const skillSprintBudgetDays = 12;

  // Fallback to role's core skills when student has 0 missing skill gaps
  const candidates: GapPlanNode[] =
    params.orderedNodes.length > 0
      ? params.orderedNodes.slice(0, skillSprintBudgetDays)
      : params.role.skills
          .filter((s) => SKILL_MAP[s.skillId])
          .slice(0, 6)
          .map((s) => ({
            skillId: s.skillId,
            effectiveHours: Math.max(3, Math.round((SKILL_MAP[s.skillId]?.estimatedHours ?? 6) * 0.5)),
            actionType: "verify_with_project" as const,
            potentialScoreGain: 0,
            roiScore: s.weight,
            prerequisites: [],
          }));

  const spans = candidates.map(() => 1);
  let remainingDaysToDistribute = skillSprintBudgetDays - candidates.length;
  while (remainingDaysToDistribute > 0 && candidates.length > 0) {
    let bestIdx = 0;
    let bestDensity = -1;
    for (let i = 0; i < candidates.length; i += 1) {
      const density = candidates[i].effectiveHours / spans[i];
      if (density > bestDensity) {
        bestDensity = density;
        bestIdx = i;
      }
    }
    spans[bestIdx] += 1;
    remainingDaysToDistribute -= 1;
  }

  const days: RoadmapDay[] = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    const span = spans[i];
    const skill = SKILL_MAP[candidate.skillId];
    if (!skill) continue;

    const prereqNames = candidate.prerequisites
      .map((p) => SKILL_MAP[p]?.name ?? p)
      .join(", ");
    const dailyHours = Number(
      Math.max(1.5, Math.min(4.5, candidate.effectiveHours / span)).toFixed(1)
    );

    for (let subDay = 1; subDay <= span; subDay += 1) {
      days.push(
        createSkillDayCard({
          dayNumber: days.length + 1,
          subDay,
          span,
          skill,
          actionType: candidate.actionType,
          prereqNames,
          dailyHours,
        })
      );
    }
  }

  // Gather top skill resources (max 4, deduplicated by URL) for Capstone Day 13
  const capstoneResources: SkillResource[] = [];
  const seenUrls = new Set<string>();
  for (const c of candidates.slice(0, 3)) {
    const s = SKILL_MAP[c.skillId];
    if (!s) continue;
    for (const r of s.resources) {
      if (!seenUrls.has(r.url) && capstoneResources.length < 4) {
        seenUrls.add(r.url);
        capstoneResources.push(r);
      }
    }
  }

  const highlightedSkills = candidates
    .slice(0, 3)
    .map((c) => SKILL_MAP[c.skillId]?.name ?? c.skillId)
    .join(", ");

  // Day 13: Capstone Integration
  days.push({
    dayNumber: days.length + 1,
    phase: "Integration & Proof",
    focusSkillId: candidates[0]?.skillId ?? null,
    skillName: `${params.role.shortTitle} Capstone`,
    title: `${params.role.shortTitle} Capstone Integration & Repo Polish`,
    actionSteps: [
      `Connect your ${highlightedSkills || params.role.shortTitle} modules into one end-to-end portfolio repository.`,
      `Add an architecture overview, setup commands, and measured performance metrics in README.md.`,
      `Run full lint, build, and smoke checks to ensure everything runs cleanly.`,
    ],
    implementationGoal: `Integrated, test-verified ${params.role.shortTitle} project repository ready for interviewer review.`,
    estimatedHours: dailyBudgetHours,
    resources: capstoneResources,
  });

  // Day 14: Resume Evidence & Drive Audit
  days.push({
    dayNumber: days.length + 1,
    phase: "Mock & Polish",
    focusSkillId: null,
    skillName: "Resume & Drive Audit",
    title: `Resume Proof Rewrite & Placement Drive Check`,
    actionSteps: [
      `Move every completed skill from Skills-only lists into quantified Project bullets (latency, %, scale).`,
      `Re-upload or re-analyze your updated resume on /student to convert 0.5x keywords into 1.0x verified proof.`,
      `Review campus drive eligibility thresholds (CGPA, backlogs, branch) and shortlist target drives.`,
    ],
    implementationGoal: `Updated project-verified resume lifting total readiness score on CampusPulse.`,
    estimatedHours: Number(Math.max(1.5, dailyBudgetHours * 0.85).toFixed(1)),
    resources: [],
  });

  // Day 15: Full Mock Interview Simulation
  days.push({
    dayNumber: days.length + 1,
    phase: "Mock & Polish",
    focusSkillId: null,
    skillName: "Mock Interview Sprint",
    title: `Final Timed Mock Interview & Feedback Loop`,
    actionSteps: [
      `Attempt 2 role-specific technical questions on /interview explaining your Days 1–13 implementation.`,
      `Complete 1 STAR behavioral question highlighting debugging impact and measurable outcomes.`,
      `Close any remaining weak rubric concepts before upcoming placement drives.`,
    ],
    implementationGoal: `Target >= 75/100 verified mock interview rubric score and full placement readiness.`,
    estimatedHours: dailyBudgetHours,
    resources: [],
  });

  return days;
}

function createSkillDayCard(params: {
  dayNumber: number;
  subDay: number;
  span: number;
  skill: SkillNode;
  actionType: "learn_and_build" | "verify_with_project";
  prereqNames: string;
  dailyHours: number;
}): RoadmapDay {
  const { dayNumber, subDay, span, skill, actionType, prereqNames, dailyHours } = params;
  const daySuffix = span > 1 ? ` (Part ${subDay}/${span})` : "";

  if (span === 1) {
    const phase: RoadmapDayPhase =
      actionType === "verify_with_project" ? "Integration & Proof" : "Core Implementation";
    return {
      dayNumber,
      phase,
      focusSkillId: skill.id,
      skillName: skill.name,
      title: `${skill.name}: Learn & Implement`,
      actionSteps: [
        `Review ${skill.name} docs and watch the paired YouTube concept tutorial.`,
        `Implement the core ${skill.name} workflow in your target codebase.`,
        `Ship deliverable: ${skill.deliverable}`,
      ],
      implementationGoal: skill.deliverable,
      estimatedHours: dailyHours,
      resources: skill.resources,
    };
  }

  if (subDay === 1) {
    return {
      dayNumber,
      phase: "Foundation & Concepts",
      focusSkillId: skill.id,
      skillName: skill.name,
      title: `${skill.name}: Concepts & Setup${daySuffix}`,
      actionSteps: [
        `Watch the ${skill.name} YouTube tutorial and map key mental models from official docs.`,
        `Set up a clean sandbox/branch${prereqNames ? ` building on ${prereqNames}` : ""}.`,
        `Implement a minimal working prototype verifying core ${skill.name} APIs.`,
      ],
      implementationGoal: `Runnable ${skill.name} starter module with core pattern verified.`,
      estimatedHours: dailyHours,
      resources: skill.resources,
    };
  }

  if (subDay < span) {
    return {
      dayNumber,
      phase: "Core Implementation",
      focusSkillId: skill.id,
      skillName: skill.name,
      title: `${skill.name}: Core Feature Build${daySuffix}`,
      actionSteps: [
        `Implement production-style ${skill.name} logic, validation, and edge-case handling.`,
        `Complete practice drills / coding exercises linked below.`,
        `Add clear code comments and incremental Git commits documenting trade-offs.`,
      ],
      implementationGoal: `Working ${skill.name} feature implementation covering edge cases.`,
      estimatedHours: dailyHours,
      resources: skill.resources,
    };
  }

  return {
    dayNumber,
    phase: "Integration & Proof",
    focusSkillId: skill.id,
    skillName: skill.name,
    title: `${skill.name}: Deliverable & Proof${daySuffix}`,
    actionSteps: [
      `Complete final deliverable: ${skill.deliverable}`,
      `Verify output with automated tests or reproducible benchmark logs.`,
      `Draft 1 quantified engineering bullet for your resume Projects section.`,
    ],
    implementationGoal: skill.deliverable,
    estimatedHours: dailyHours,
    resources: skill.resources,
  };
}
