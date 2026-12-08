import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { RoleIdSchema, StudentProfileBaseSchema } from "@/lib/api/schemas";
import { evaluateStudentReadiness } from "@/lib/engine/readinessScorer";
import { generateAdaptiveRoadmap } from "@/lib/engine/roadmapGenerator";

export const runtime = "nodejs";

const RoadmapRequestSchema = StudentProfileBaseSchema.omit({
  id: true,
  email: true,
}).extend({
  name: z.string().trim().min(1).max(100).default("Student"),
  branch: z.string().trim().min(2).max(20).default("CSE"),
  semester: z.number().int().min(1).max(8).default(7),
  cgpa: z.number().min(0).max(100).default(7.5),
  activeBacklogs: z.number().int().min(0).max(20).default(0),
  targetRole: RoleIdSchema,
  dsaLevel: z.number().int().min(1).max(5).default(3),
  resumeText: z.string().max(20000).default(""),
  weeklyHours: z.number().int().min(4).max(35).default(10),
  completedTaskIds: z.array(z.string().max(60)).nullable().optional(),
});

export async function POST(req: Request) {
  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = RoadmapRequestSchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid roadmap request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { weeklyHours, completedTaskIds, manualSkillIds, ...rest } = parsed.data;
    const profile = { ...rest, manualSkillIds: manualSkillIds ?? undefined };
    const readiness = evaluateStudentReadiness(profile);
    const roadmap = generateAdaptiveRoadmap({
      readiness,
      roleId: profile.targetRole,
      weeklyHoursBudget: weeklyHours,
      completedTaskIds: completedTaskIds ?? undefined,
    });

    return NextResponse.json({ readiness, roadmap });
  } catch {
    return NextResponse.json({ error: "Failed to generate adaptive roadmap." }, { status: 500 });
  }
}
