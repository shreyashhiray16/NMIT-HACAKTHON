import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { StudentProfileBaseSchema } from "@/lib/api/schemas";
import { deleteCohortStudent, upsertCohortStudent } from "@/lib/db/repository";
import { requireTpoAdmin } from "@/lib/api/tpoAuth";

export const runtime = "nodejs";

const UpsertStudentSchema = StudentProfileBaseSchema.extend({
  name: z.string().trim().min(2).max(100),
  semester: z.number().int().min(1).max(8).default(7),
  dsaLevel: z.number().int().min(1).max(5).default(3),
  resumeText: z.string().max(20000).default(""),
});

export async function POST(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = UpsertStudentSchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid student profile", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, email, manualSkillIds, ...rest } = parsed.data;
    const saved = await upsertCohortStudent({
      ...rest,
      id: id ?? undefined,
      email: email || undefined,
      manualSkillIds: manualSkillIds ?? undefined,
    });
    return NextResponse.json({ student: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save student profile." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing student id parameter." }, { status: 400 });
    }

    const deleted = await deleteCohortStudent(id);
    if (!deleted) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ error: "Failed to delete student record." }, { status: 500 });
  }
}
