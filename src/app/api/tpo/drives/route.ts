import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api/parseJson";
import { RoleIdSchema } from "@/lib/api/schemas";
import {
  createPlacementDrive,
  deletePlacementDrive,
  updatePlacementDrive,
} from "@/lib/db/repository";
import { requireTpoAdmin } from "@/lib/api/tpoAuth";

export const runtime = "nodejs";

const DriveBodySchema = z.object({
  companyName: z.string().trim().min(2).max(80),
  roleTitle: z.string().trim().min(2).max(100),
  roleId: RoleIdSchema,
  packageLpa: z.number().min(1).max(150),
  minCgpa: z.number().min(0).max(10),
  maxBacklogs: z.number().int().min(0).max(10),
  minReadiness: z.number().min(20).max(95),
  allowedBranches: z.array(z.string().trim().min(2).max(20)).min(1),
  driveDate: z.string().trim().min(4).max(30),
  location: z.string().trim().min(2).max(60).default("Bengaluru"),
});

export async function POST(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = DriveBodySchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid placement drive payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const drive = await createPlacementDrive(parsed.data);
    return NextResponse.json({ drive }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create placement drive." }, { status: 500 });
  }
}

const UpdateDriveSchema = DriveBodySchema.extend({
  id: z.string().trim().min(2).max(64),
});

export async function PATCH(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  const json = await parseJsonBody(req);
  if (!json.ok) return json.response;

  try {
    const parsed = UpdateDriveSchema.safeParse(json.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid drive update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;
    const drive = await updatePlacementDrive(id, fields);
    if (!drive) {
      return NextResponse.json({ error: "Placement drive not found." }, { status: 404 });
    }
    return NextResponse.json({ drive });
  } catch {
    return NextResponse.json({ error: "Failed to update placement drive." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing drive id parameter." }, { status: 400 });
    }

    const deleted = await deletePlacementDrive(id);
    if (!deleted) {
      return NextResponse.json({ error: "Placement drive not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ error: "Failed to delete placement drive." }, { status: 500 });
  }
}
