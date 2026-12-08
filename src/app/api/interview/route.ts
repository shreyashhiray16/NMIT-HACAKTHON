import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { RoleIdSchema } from "@/lib/api/schemas";
import { checkRateLimit, extractClientKey } from "@/lib/api/rateLimit";
import { INTERVIEW_QUESTIONS } from "@/lib/data/questions";
import { saveInterviewAttempt } from "@/lib/db/repository";
import { evaluateInterviewHybrid, selectInterviewQuestion } from "@/lib/engine/interviewCoach";
import type { RoleId } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const roleParam = searchParams.get("role") as RoleId | null;
    const rawType = searchParams.get("type");
    const typeParam: "technical" | "behavioral" | "all" =
      rawType === "technical" || rawType === "behavioral" ? rawType : "all";
    const rawDiff = searchParams.get("difficulty");
    const difficultyParam: "Easy" | "Medium" | "Hard" | "all" =
      rawDiff === "Easy" || rawDiff === "Medium" || rawDiff === "Hard" ? rawDiff : "all";
    const randomParam = searchParams.get("random") === "true";

    const exclude = (searchParams.get("exclude") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const validRole =
      roleParam && ["sde", "fullstack", "data_ml", "cloud_devops", "product_analyst"].includes(roleParam)
        ? roleParam
        : undefined;

    const question = selectInterviewQuestion({
      roleId: validRole,
      type: typeParam,
      difficulty: difficultyParam,
      excludeIds: exclude,
      random: randomParam,
    });

    const matchingPool = INTERVIEW_QUESTIONS.filter(
      (q) =>
        (!validRole || q.roleIds.includes(validRole)) &&
        (typeParam === "all" || q.type === typeParam) &&
        (difficultyParam === "all" || q.difficulty === difficultyParam)
    );

    return NextResponse.json({
      question,
      poolCount: matchingPool.length,
      totalBankCount: INTERVIEW_QUESTIONS.length,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load mock interview question." }, { status: 500 });
  }
}

const InterviewSubmitSchema = z.object({
  studentId: z.string().trim().max(120).nullable().optional(),
  questionId: z.string().min(2).max(64),
  roleId: RoleIdSchema,
  answerText: z.string().trim().min(10, "Please write at least 10 characters.").max(4000),
});

export async function POST(req: Request) {
  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = InterviewSubmitSchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid interview submission", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(extractClientKey(req, "interview-ai"), 15, 60_000);
    const result = await evaluateInterviewHybrid({
      questionId: parsed.data.questionId,
      roleId: parsed.data.roleId,
      answerText: parsed.data.answerText,
      skipAi: !rate.allowed,
    });

    await saveInterviewAttempt(parsed.data.studentId || "anonymous", result);
    return NextResponse.json({
      evaluation: result,
      rateLimitedFallback: !rate.allowed,
    });
  } catch {
    return NextResponse.json({ error: "Failed to evaluate interview response." }, { status: 500 });
  }
}
