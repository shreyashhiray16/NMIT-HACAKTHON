import { describe, expect, it } from "vitest";
import { INTERVIEW_QUESTIONS } from "../data/questions";
import { ROLE_LIST } from "../data/roles";
import { SEED_COHORT_STUDENTS, SEED_PLACEMENT_DRIVES } from "../data/seedCohort";
import { SKILL_CATALOG } from "../data/skills";
import { evaluateInterviewDeterministic, selectInterviewQuestion } from "./interviewCoach";
import { evaluateStudentReadiness, normalizeCgpa, simulateWhatIfScore } from "./readinessScorer";
import { parseResumeText } from "./resumeParser";
import { generateAdaptiveRoadmap } from "./roadmapGenerator";
import { computeTpoOverview, matchStudentToDrive } from "./tpoAnalytics";

describe("resumeParser", () => {
  it("disambiguates Java vs JavaScript and C++ properly", () => {
    const parsed = parseResumeText(`
      SKILLS
      JavaScript, C++, SQL
      PROJECTS
      - Built an API in Node.js with PostgreSQL handling 500+ requests and reduced latency by 30%.
    `);
    expect(parsed.allDetectedSkillIds).toContain("javascript");
    expect(parsed.allDetectedSkillIds).toContain("cpp");
    expect(parsed.allDetectedSkillIds).not.toContain("java");
    expect(parsed.verifiedSkillIds).toContain("nodejs");
    expect(parsed.verifiedSkillIds).toContain("sql");
    expect(parsed.listedOnlySkillIds).toContain("cpp");
    expect(parsed.quantifiedMetricsCount).toBeGreaterThanOrEqual(2);
  });

  it("handles empty or minimal text safely without crashing", () => {
    const parsed = parseResumeText("   ");
    expect(parsed.allDetectedSkillIds).toEqual([]);
    expect(parsed.projectCountEstimate).toBe(0);
  });

  it("detects 10.0 CGPA, percentage scores, and Work Summary / Technical Experience sections", () => {
    const parsed = parseResumeText(`
      CGPA: 10.0/10
      TECHNICAL EXPERIENCE
      Engineered a Docker and Redis microservice saving $12k annually across 5k users.
    `);
    expect(parsed.inferredCgpa).toBe(10);
    expect(parsed.verifiedSkillIds).toContain("docker");
    expect(parsed.verifiedSkillIds).toContain("redis");
    expect(parsed.quantifiedMetricsCount).toBeGreaterThanOrEqual(2);
  });
});

describe("readinessScorer", () => {
  it("normalizes percentage GPAs onto a 10-point scale", () => {
    expect(normalizeCgpa(84)).toBe(8.4);
    expect(normalizeCgpa(8.75)).toBe(8.75);
    expect(normalizeCgpa(-2)).toBe(0);
  });

  it("rewards project-verified skills over listed-only skills and flags backlogs", () => {
    const verified = evaluateStudentReadiness({
      name: "Verified Candidate",
      branch: "CSE",
      semester: 7,
      cgpa: 8.5,
      activeBacklogs: 0,
      targetRole: "sde",
      dsaLevel: 4,
      resumeText: `SKILLS\nJava, SQL, Git\nPROJECTS\n- Engineered Java REST API with SQL indexing reducing p95 latency by 40% for 800+ users.`,
    });

    const listedOnly = evaluateStudentReadiness({
      name: "Listed Only Candidate",
      branch: "CSE",
      semester: 7,
      cgpa: 8.5,
      activeBacklogs: 2,
      targetRole: "sde",
      dsaLevel: 4,
      resumeText: `SKILLS\nJava, SQL, Git`,
    });

    expect(verified.breakdown.skillCoverageScore).toBeGreaterThan(listedOnly.breakdown.skillCoverageScore);
    expect(verified.totalScore).toBeGreaterThan(listedOnly.totalScore);
    expect(verified.eligibilityFlag).toBe("clear");
    expect(listedOnly.eligibilityFlag).toBe("backlog_blocked");
  });

  it("What-If simulation strictly increases score when missing core skills are toggled", () => {
    const baseInput = {
      name: "Sim User",
      branch: "ISE",
      semester: 7,
      cgpa: 7.6,
      activeBacklogs: 0,
      targetRole: "fullstack" as const,
      dsaLevel: 3,
      resumeText: `SKILLS\nHTML, CSS, JavaScript`,
    };
    const base = evaluateStudentReadiness(baseInput);
    const boosted = simulateWhatIfScore(baseInput, "fullstack", ["react", "typescript", "sql"]);
    expect(boosted.totalScore).toBeGreaterThan(base.totalScore);
  });
});

describe("roadmapGenerator", () => {
  it("places prerequisites before dependent skills and respects weekly hours budget", () => {
    const readiness = evaluateStudentReadiness({
      name: "Roadmap Learner",
      branch: "CSE",
      semester: 6,
      cgpa: 7.8,
      activeBacklogs: 0,
      targetRole: "fullstack",
      dsaLevel: 2,
      resumeText: "SKILLS\nHTML, CSS",
    });

    const roadmap = generateAdaptiveRoadmap({
      readiness,
      weeklyHoursBudget: 10,
    });

    expect(roadmap.weeks.length).toBeGreaterThan(0);
    for (const week of roadmap.weeks) {
      expect(week.totalHours).toBeLessThanOrEqual(10);
    }

    const firstAppearanceWeek = new Map<string, number>();
    for (const week of roadmap.weeks) {
      for (const task of week.tasks) {
        if (!firstAppearanceWeek.has(task.skillId)) {
          firstAppearanceWeek.set(task.skillId, week.weekNumber);
        }
      }
    }

    if (firstAppearanceWeek.has("javascript") && firstAppearanceWeek.has("react")) {
      expect(firstAppearanceWeek.get("javascript")!).toBeLessThanOrEqual(
        firstAppearanceWeek.get("react")!
      );
    }
    if (firstAppearanceWeek.has("react") && firstAppearanceWeek.has("nextjs")) {
      expect(firstAppearanceWeek.get("react")!).toBeLessThanOrEqual(
        firstAppearanceWeek.get("nextjs")!
      );
    }
    expect(roadmap.projectedFinalScore).toBeGreaterThanOrEqual(roadmap.baselineScore);

    const firstTaskId = roadmap.weeks[0].tasks[0].taskId;
    const progressed = generateAdaptiveRoadmap({
      readiness,
      weeklyHoursBudget: 10,
      completedTaskIds: [firstTaskId],
    });
    expect(progressed.currentScoreWithCompleted).toBeGreaterThanOrEqual(progressed.baselineScore);
    expect(progressed.completedSkillIds.length).toBeGreaterThan(0);
  });

  it("skill catalog prerequisites contain zero cycles", () => {
    const visited = new Set<string>();
    const stack = new Set<string>();
    const map = new Map(SKILL_CATALOG.map((s) => [s.id, s]));

    const hasCycle = (id: string): boolean => {
      if (stack.has(id)) return true;
      if (visited.has(id)) return false;
      visited.add(id);
      stack.add(id);
      for (const p of map.get(id)?.prerequisites ?? []) {
        if (hasCycle(p)) return true;
      }
      stack.delete(id);
      return false;
    };

    for (const skill of SKILL_CATALOG) {
      expect(hasCycle(skill.id)).toBe(false);
    }
  });

  it("builds a complete 15-day implementation plan even when gaps are empty", () => {
    const gapReadiness = evaluateStudentReadiness({
      name: "Gap Builder",
      branch: "CSE",
      semester: 6,
      cgpa: 7.5,
      activeBacklogs: 0,
      targetRole: "fullstack",
      dsaLevel: 2,
      resumeText: "SKILLS\nHTML, CSS",
    });

    const withGaps = generateAdaptiveRoadmap({
      readiness: gapReadiness,
      weeklyHoursBudget: 12,
    });
    expect(withGaps.fifteenDayPlan).toHaveLength(15);
    expect(withGaps.fifteenDayPlan.map((d) => d.dayNumber)).toEqual(
      Array.from({ length: 15 }, (_, idx) => idx + 1)
    );
    for (const day of withGaps.fifteenDayPlan) {
      expect(day.actionSteps.length).toBeGreaterThanOrEqual(3);
      expect(day.implementationGoal.length).toBeGreaterThan(10);
      expect(day.estimatedHours).toBeGreaterThan(0);
    }

    const jsDay = withGaps.fifteenDayPlan.findIndex((d) => d.focusSkillId === "javascript");
    const reactDay = withGaps.fifteenDayPlan.findIndex((d) => d.focusSkillId === "react");
    if (jsDay !== -1 && reactDay !== -1) {
      expect(jsDay).toBeLessThan(reactDay);
    }

    const fullRole = ROLE_LIST.find((r) => r.id === "sde")!;
    const readyReadiness = evaluateStudentReadiness({
      name: "Verified Candidate",
      branch: "CSE",
      semester: 8,
      cgpa: 8.9,
      activeBacklogs: 0,
      targetRole: "sde",
      dsaLevel: 5,
      resumeText: "EXPERIENCE\nBuilt scalable APIs with Git and Testing.",
      manualSkillIds: fullRole.skills.map((s) => s.skillId),
    });

    const readyRoadmap = generateAdaptiveRoadmap({
      readiness: readyReadiness,
      weeklyHoursBudget: 10,
    });
    expect(readyRoadmap.fifteenDayPlan).toHaveLength(15);
    expect(readyRoadmap.fifteenDayPlan[14].phase).toBe("Mock & Polish");
  });
});

describe("interviewCoach", () => {
  it("scores strong structured technical answers higher than brief generic answers", () => {
    const q = selectInterviewQuestion({ roleId: "sde", type: "technical" });
    const strong = evaluateInterviewDeterministic({
      question: q,
      roleId: "sde",
      answerText:
        "First I would run EXPLAIN ANALYZE to diagnose whether a full table scan is happening. Then I would add a composite B-Tree index ordered by branch, semester, and cgpa based on selectivity. However, indexes add write overhead on INSERT/UPDATE and extra storage, so we should avoid redundant indexes and consider keyset pagination.",
    });
    const weak = evaluateInterviewDeterministic({
      question: q,
      roleId: "sde",
      answerText: "I would just restart the database and add more RAM.",
    });

    expect(strong.totalScore).toBeGreaterThan(weak.totalScore + 30);
    expect(strong.matchedConcepts.length).toBeGreaterThanOrEqual(2);
    expect(strong.evaluationMode).toBe("deterministic");
  });

  it("contains 100+ unique valid questions covering every role and question type", () => {
    expect(INTERVIEW_QUESTIONS.length).toBeGreaterThanOrEqual(108);
    const ids = new Set(INTERVIEW_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(INTERVIEW_QUESTIONS.length);

    for (const role of ROLE_LIST) {
      const tech = INTERVIEW_QUESTIONS.filter(
        (q) => q.roleIds.includes(role.id) && q.type === "technical"
      );
      const behav = INTERVIEW_QUESTIONS.filter(
        (q) => q.roleIds.includes(role.id) && q.type === "behavioral"
      );
      expect(tech.length).toBeGreaterThanOrEqual(10);
      expect(behav.length).toBeGreaterThanOrEqual(10);
    }

    for (const q of INTERVIEW_QUESTIONS) {
      expect(q.expectedConcepts.length).toBeGreaterThanOrEqual(3);
      expect(q.sampleStrongOutline.length).toBeGreaterThan(20);
    }
  });

  it("pairs every skill in SKILL_CATALOG with documentation/practice and a YouTube reference", () => {
    expect(SKILL_CATALOG.length).toBe(36);

    for (const skill of SKILL_CATALOG) {
      const hasDocOrPractice = skill.resources.some(
        (res) => res.type === "docs" || res.type === "practice"
      );
      const videoResource = skill.resources.find((res) => res.type === "video");

      expect(hasDocOrPractice).toBe(true);
      expect(videoResource).toBeDefined();
      expect(videoResource?.url.startsWith("https://www.youtube.com/")).toBe(true);
    }
  });
});

describe("tpoAnalytics", () => {
  it("enforces hard academic gates and computes campus bottlenecks", () => {
    const drive = SEED_PLACEMENT_DRIVES[0]; // minCgpa 7.5, maxBacklogs 0
    const blockedStudent = SEED_COHORT_STUDENTS.find((s) => s.activeBacklogs > 0)!;
    const readiness = evaluateStudentReadiness(blockedStudent);
    const match = matchStudentToDrive(blockedStudent, readiness, drive);

    expect(match.status).toBe("INELIGIBLE");
    expect(match.ineligibleReasons.length).toBeGreaterThan(0);

    const overview = computeTpoOverview(SEED_COHORT_STUDENTS, SEED_PLACEMENT_DRIVES);
    expect(overview.totalStudents).toBe(SEED_COHORT_STUDENTS.length);
    expect(overview.bottlenecks.length).toBeGreaterThan(0);
    expect(overview.histogramBuckets.reduce((acc, b) => acc + b.count, 0)).toBe(
      SEED_COHORT_STUDENTS.length
    );
  });
});
