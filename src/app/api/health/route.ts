import { NextResponse } from "next/server";
import { getDatabaseHealth } from "@/lib/db/repository";

export const runtime = "nodejs";

export async function GET() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const dbHealth = await getDatabaseHealth();

  return NextResponse.json({
    status: "ok",
    storageMode: dbHealth.storageMode,
    counts: {
      students: dbHealth.studentCount,
      drives: dbHealth.driveCount,
    },
    aiMode: hasGemini ? "gemini" : hasOpenAi ? "openai" : "deterministic-fallback",
    timestamp: new Date().toISOString(),
  });
}
