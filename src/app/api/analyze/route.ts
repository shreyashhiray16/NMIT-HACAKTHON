import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { StudentProfileBaseSchema } from "@/lib/api/schemas";
import { checkRateLimit, extractClientKey } from "@/lib/api/rateLimit";
import {
  listPlacementDrives,
  saveReadinessAnalysis,
  upsertCohortStudent,
} from "@/lib/db/repository";
import { evaluateStudentReadiness } from "@/lib/engine/readinessScorer";
import { matchStudentToDrive } from "@/lib/engine/tpoAnalytics";

export const runtime = "nodejs";

const AnalyzeSchema = StudentProfileBaseSchema.extend({
  mockInterviewAvg: z.number().min(0).max(100).nullable().optional(),
  saveToCohort: z.boolean().optional(),
});

export async function POST(req: Request) {
  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = AnalyzeSchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { saveToCohort, id, email, manualSkillIds, ...rest } = parsed.data;
    if (saveToCohort) {
      const rate = checkRateLimit(extractClientKey(req, "cohort-intake"), 5, 10 * 60_000);
      if (!rate.allowed) {
        return NextResponse.json(
          { error: "Too many cohort submissions. Please wait and try again." },
          { status: 429, headers: { "Retry-After": "600" } }
        );
      }
    }

    const profile = {
      ...rest,
      id: id ?? undefined,
      email: email || undefined,
      manualSkillIds: manualSkillIds ?? undefined,
    };

    const readiness = evaluateStudentReadiness(profile);
    const drives = await listPlacementDrives();
    const driveMatches = drives.map((drive) => matchStudentToDrive(profile, readiness, drive));

    let savedProfile = null;
    if (saveToCohort) {
      // Public cohort submissions may create a profile, but must never overwrite an existing ID.
      savedProfile = await upsertCohortStudent({ ...profile, id: undefined });
      await saveReadinessAnalysis(savedProfile.id || profile.name, readiness);
    }

    return NextResponse.json({
      readiness,
      driveMatches,
      savedProfile,
    });
  } catch {
    return NextResponse.json({ error: "Failed to analyze readiness profile." }, { status: 500 });
  }
}
