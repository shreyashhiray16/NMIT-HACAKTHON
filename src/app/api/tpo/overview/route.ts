import { NextResponse } from "next/server";
import { listCohortStudents, listPlacementDrives } from "@/lib/db/repository";
import { evaluateStudentReadiness } from "@/lib/engine/readinessScorer";
import { computeTpoOverview, matchStudentToDrive } from "@/lib/engine/tpoAnalytics";
import { requireTpoAdmin } from "@/lib/api/tpoAuth";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const authError = requireTpoAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const branch = searchParams.get("branch") || "ALL";
    const driveId = searchParams.get("driveId");

    const [students, drives] = await Promise.all([
      listCohortStudents(),
      listPlacementDrives(),
    ]);

    const overview = computeTpoOverview(students, drives, branch);

    let selectedDriveMatches = null;
    if (driveId) {
      const targetDrive = drives.find((d) => d.id === driveId);
      if (targetDrive) {
        const filteredStudents =
          branch !== "ALL" ? students.filter((s) => s.branch === branch) : students;

        selectedDriveMatches = filteredStudents.map((stu) => {
          const readiness = evaluateStudentReadiness(stu);
          const match = matchStudentToDrive(stu, readiness, targetDrive);
          return {
            studentId: stu.id || stu.name,
            studentName: stu.name,
            branch: stu.branch,
            cgpa: readiness.normalizedCgpa,
            activeBacklogs: stu.activeBacklogs,
            ...match,
          };
        });
      }
    }

    return NextResponse.json(
      {
        overview,
        selectedDriveMatches,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to load TPO analytics overview." }, { status: 500 });
  }
}
