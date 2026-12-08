import { SKILL_CATALOG } from "../data/skills";
import type { ParsedResumeSignals } from "../types";

const ACTION_VERBS = [
  "architected",
  "automated",
  "built",
  "created",
  "decreased",
  "deployed",
  "designed",
  "developed",
  "engineered",
  "implemented",
  "improved",
  "increased",
  "integrated",
  "launched",
  "migrated",
  "modeled",
  "optimized",
  "orchestrated",
  "reduced",
  "refactored",
  "scaled",
  "shipped",
  "streamlined",
  "tested",
  "trained",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Precompile skill and action-verb patterns once at module load
const COMPILED_SKILL_PATTERNS: { id: string; patterns: RegExp[] }[] = SKILL_CATALOG.map(
  (skill) => {
    const terms = [skill.name, skill.id.replace(/_/g, " "), ...skill.aliases];
    return {
      id: skill.id,
      patterns: terms.map(
        (term) => new RegExp(`(?<![a-z0-9+#.])${escapeRegex(term.toLowerCase())}(?![a-z0-9+#.])`, "i")
      ),
    };
  }
);

const COMPILED_ACTION_VERB_PATTERNS: RegExp[] = ACTION_VERBS.map(
  (verb) => new RegExp(`\\b${verb}\\b`, "g")
);

/**
 * Splits resume text into a skills-header portion and a project/experience evidence portion.
 * Skills present inside project/experience context are treated as evidence-backed.
 */
function splitResumeEvidenceText(rawText: string): {
  evidenceText: string;
  hasProjectOrExpHeading: boolean;
} {
  const lines = rawText.split(/\r?\n/);
  const evidenceLines: string[] = [];
  let currentSection: "neutral" | "skills" | "evidence" = "neutral";
  let hasProjectOrExpHeading = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const lower = trimmed.toLowerCase();

    if (
      /^(skills|technical skills|tech stack|core competencies|tools|technologies)\b[:\s-]*$/i.test(
        lower
      ) ||
      /^(skills|technical skills|tech stack|technologies)\s*:/i.test(lower)
    ) {
      currentSection = "skills";
      continue;
    }

    if (
      /^(projects|academic projects|key projects|personal projects|open source|experience|work experience|technical experience|professional experience|work summary|internship|internships|hackathons)\b[:\s-]*$/i.test(
        lower
      ) ||
      /^(projects|experience|internships|work summary|hackathons)\s*:/i.test(lower)
    ) {
      currentSection = "evidence";
      hasProjectOrExpHeading = true;
      continue;
    }

    if (
      /^(education|certifications|hobbies|declaration|references|summary|objective|profile)\b[:\s-]*$/i.test(
        lower
      )
    ) {
      currentSection = "neutral";
      continue;
    }

    if (currentSection === "evidence") {
      evidenceLines.push(trimmed);
    } else if (
      currentSection === "neutral" &&
      trimmed.length > 28 &&
      (/^[-•*]\s+/.test(trimmed) ||
        /\b(built|developed|engineered|implemented|deployed|designed|trained|automated|reduced|improved)\b/i.test(
          lower
        ))
    ) {
      evidenceLines.push(trimmed);
    }
  }

  return {
    evidenceText: evidenceLines.join("\n"),
    hasProjectOrExpHeading,
  };
}

function detectSkillsInText(text: string): Set<string> {
  const lower = text.toLowerCase();
  const matched = new Set<string>();
  if (!lower.trim()) return matched;

  for (const entry of COMPILED_SKILL_PATTERNS) {
    if (entry.patterns.some((pattern) => pattern.test(lower))) {
      matched.add(entry.id);
    }
  }

  return matched;
}

/**
 * Extracts normalized technical skills, project evidence signals, and structural indicators
 * from raw resume text using deterministic pattern analysis.
 */
export function parseResumeText(rawText: string): ParsedResumeSignals {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const { evidenceText, hasProjectOrExpHeading } = splitResumeEvidenceText(text);

  const allSkills = detectSkillsInText(text);
  const evidenceSkills = detectSkillsInText(evidenceText);

  const verifiedSkillIds: string[] = [];
  const listedOnlySkillIds: string[] = [];

  for (const id of allSkills) {
    if (evidenceSkills.has(id)) {
      verifiedSkillIds.push(id);
    } else {
      listedOnlySkillIds.push(id);
    }
  }

  const sectionsDetected = {
    education: /\b(education|b\.?tech|b\.?e\.?|bachelor|university|college|cgpa|gpa|semester)\b/i.test(lower),
    projects: hasProjectOrExpHeading || /\b(projects?|built|developed|engineered)\b/i.test(lower),
    experience: /\b(experience|intern|internship|software engineer|analyst at)\b/i.test(lower),
    skills: /\b(skills|tech stack|technologies|languages)\b/i.test(lower) || allSkills.size >= 3,
    links: /(github\.com|linkedin\.com|https?:\/\/|portfolio|\.dev\b)/i.test(lower),
  };

  const bulletMatches = text.match(/^\s*[-•*]\s+.{15,}/gm) ?? [];
  const numberedProjectMatches = text.match(/^\s*\d+[.)]\s+.{8,}/gm) ?? [];
  const projectCountEstimate = Math.min(
    6,
    Math.max(
      numberedProjectMatches.length,
      sectionsDetected.projects ? Math.max(1, Math.floor(bulletMatches.length / 2)) : 0
    )
  );

  let actionVerbCount = 0;
  for (const verbPattern of COMPILED_ACTION_VERB_PATTERNS) {
    const matches = lower.match(verbPattern);
    if (matches) actionVerbCount += matches.length;
  }

  const metricMatches =
    text.match(
      /(\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|[$₹]\s*\d+(?:[.,]\d+)?[kKmM]?|\b\d+(?:\.\d+)?[kKmM]\+?\s*(?:users|students|requests|rows|records)?|\b\d{2,}\+?\s*(?:users|students|requests|req\/s|rows|records|ms|sec|seconds|hours|pdfs|endpoints)\b|\bp95\b|\broc-auc\b)/gi
    ) ?? [];

  const cgpaMatch = text.match(
    /\b(?:cgpa|gpa|percentage)\s*[:=-]?\s*(10(?:\.0{1,2})?|\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*10|%)?/i
  );
  let inferredCgpa: number | null = null;
  if (cgpaMatch) {
    const parsed = Number.parseFloat(cgpaMatch[1]);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 100) {
      const scaled = parsed > 10 ? parsed / 10 : parsed;
      inferredCgpa = Number(Math.min(10, scaled).toFixed(2));
    }
  }

  return {
    rawLength: text.length,
    verifiedSkillIds: verifiedSkillIds.sort(),
    listedOnlySkillIds: listedOnlySkillIds.sort(),
    allDetectedSkillIds: Array.from(allSkills).sort(),
    sectionsDetected,
    projectCountEstimate,
    actionVerbCount,
    quantifiedMetricsCount: metricMatches.length,
    inferredCgpa,
  };
}
