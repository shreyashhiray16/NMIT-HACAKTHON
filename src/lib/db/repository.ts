import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { SEED_COHORT_STUDENTS, SEED_PLACEMENT_DRIVES } from "../data/seedCohort";
import type {
  InterviewEvaluationResult,
  PlacementDrive,
  ReadinessResult,
  RoleId,
  StudentProfileInput,
} from "../types";

export type StorageMode =
  | "turso"
  | "sqlite-local"
  | "sqlite-tmp"
  | "sqlite-memory"
  | "memory-fallback";

interface DatabaseTarget {
  url: string;
  authToken?: string;
  mode: Exclude<StorageMode, "memory-fallback">;
}

interface MemoryStore {
  students: StudentProfileInput[];
  drives: PlacementDrive[];
  interviews: {
    id: string;
    studentId: string;
    result: InterviewEvaluationResult;
    createdAt: string;
  }[];
  analyses: {
    id: string;
    studentId: string;
    result: ReadinessResult;
    createdAt: string;
  }[];
}

const globalForStore = globalThis as unknown as {
  __campuspulseMemoryFallback?: MemoryStore;
  __campuspulseSqliteClient?: Client;
  __campuspulseSqliteUrl?: string;
  __campuspulseActiveMode?: StorageMode;
  __campuspulseSchemaPromise?: Promise<void>;
  __campuspulseInitPromise?: Promise<Client | null>;
};

function getMemoryFallback(): MemoryStore {
  if (!globalForStore.__campuspulseMemoryFallback) {
    globalForStore.__campuspulseMemoryFallback = {
      students: SEED_COHORT_STUDENTS.map((s) => ({ ...s })),
      drives: SEED_PLACEMENT_DRIVES.map((d) => ({ ...d })),
      interviews: [],
      analyses: [],
    };
  }
  return globalForStore.__campuspulseMemoryFallback;
}

function buildTargetCandidates(): DatabaseTarget[] {
  const candidates: DatabaseTarget[] = [];

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    candidates.push({
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN?.trim(),
      mode: "turso",
    });
  }

  const customPath = process.env.SQLITE_DB_PATH?.trim();
  if (customPath === ":memory:") {
    candidates.push({ url: ":memory:", mode: "sqlite-memory" });
  } else if (customPath) {
    candidates.push({ url: `file:${customPath}`, mode: "sqlite-local" });
  } else if (process.env.VERCEL === "1") {
    candidates.push({ url: "file:/tmp/campuspulse.db", mode: "sqlite-tmp" });
  } else {
    const localDb = path.join(process.cwd(), ".data", "campuspulse.db");
    candidates.push({ url: `file:${localDb}`, mode: "sqlite-local" });
    candidates.push({ url: "file:/tmp/campuspulse.db", mode: "sqlite-tmp" });
  }

  return candidates;
}

export function getStorageMode(): StorageMode {
  return globalForStore.__campuspulseActiveMode ?? buildTargetCandidates()[0]?.mode ?? "memory-fallback";
}

async function ensureSchemaAndSeed(client: Client, isFileSqlite: boolean): Promise<void> {
  if (isFileSqlite) {
    await client.execute("PRAGMA journal_mode = WAL");
    await client.execute("PRAGMA busy_timeout = 5000");
  }

  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS student_profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT,
        branch TEXT NOT NULL,
        semester INTEGER NOT NULL,
        cgpa REAL NOT NULL,
        active_backlogs INTEGER NOT NULL,
        target_role TEXT NOT NULL,
        dsa_level INTEGER NOT NULL,
        mock_interview_avg REAL,
        resume_text TEXT NOT NULL,
        manual_skills_json TEXT,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS placement_drives (
        id TEXT PRIMARY KEY,
        company_name TEXT NOT NULL,
        role_title TEXT NOT NULL,
        role_id TEXT NOT NULL,
        package_lpa REAL NOT NULL,
        min_cgpa REAL NOT NULL,
        max_backlogs INTEGER NOT NULL,
        min_readiness REAL NOT NULL,
        allowed_branches_json TEXT NOT NULL,
        drive_date TEXT NOT NULL,
        location TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS interview_attempts (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        question_id TEXT NOT NULL,
        role_id TEXT NOT NULL,
        total_score REAL NOT NULL,
        evaluation_mode TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS readiness_analyses (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        role_id TEXT NOT NULL,
        total_score REAL NOT NULL,
        tier TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_students_branch ON student_profiles(branch)`,
      `CREATE INDEX IF NOT EXISTS idx_drives_role ON placement_drives(role_id)`,
      `CREATE INDEX IF NOT EXISTS idx_interviews_student ON interview_attempts(student_id)`,
    ],
    "write"
  );

  const studentCountRes = await client.execute("SELECT COUNT(*) as cnt FROM student_profiles");
  if (Number(studentCountRes.rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    await client.batch(
      SEED_COHORT_STUDENTS.map((s) => ({
        sql: `INSERT INTO student_profiles (
          id, name, email, branch, semester, cgpa, active_backlogs, target_role,
          dsa_level, mock_interview_avg, resume_text, manual_skills_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          s.id || `stu-${crypto.randomUUID()}`,
          s.name,
          s.email ?? null,
          s.branch,
          s.semester,
          s.cgpa,
          s.activeBacklogs,
          s.targetRole,
          s.dsaLevel,
          s.mockInterviewAvg ?? null,
          s.resumeText,
          JSON.stringify(s.manualSkillIds ?? []),
          now,
        ],
      })),
      "write"
    );
  }

  const driveCountRes = await client.execute("SELECT COUNT(*) as cnt FROM placement_drives");
  if (Number(driveCountRes.rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    await client.batch(
      SEED_PLACEMENT_DRIVES.map((d) => ({
        sql: `INSERT INTO placement_drives (
          id, company_name, role_title, role_id, package_lpa, min_cgpa,
          max_backlogs, min_readiness, allowed_branches_json, drive_date, location, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          d.id,
          d.companyName,
          d.roleTitle,
          d.roleId,
          d.packageLpa,
          d.minCgpa,
          d.maxBacklogs,
          d.minReadiness,
          JSON.stringify(d.allowedBranches),
          d.driveDate,
          d.location,
          now,
        ],
      })),
      "write"
    );
  }
}

async function getSqliteClient(): Promise<Client | null> {
  const candidates = buildTargetCandidates();
  const primary = candidates[0];

  if (
    globalForStore.__campuspulseSqliteClient &&
    globalForStore.__campuspulseSchemaPromise &&
    globalForStore.__campuspulseSqliteUrl === primary.url
  ) {
    try {
      await globalForStore.__campuspulseSchemaPromise;
      return globalForStore.__campuspulseSqliteClient;
    } catch {
      globalForStore.__campuspulseSqliteClient = undefined;
      globalForStore.__campuspulseSchemaPromise = undefined;
    }
  }

  // Deduplicate concurrent cold-start initialization across parallel API calls
  if (globalForStore.__campuspulseInitPromise) {
    return globalForStore.__campuspulseInitPromise;
  }

  globalForStore.__campuspulseInitPromise = (async () => {
    for (const target of candidates) {
      try {
        if (target.url.startsWith("file:")) {
          const filePath = target.url.slice(5);
          fs.mkdirSync(path.dirname(filePath), { recursive: true });
        }
        const client = createClient({ url: target.url, authToken: target.authToken });
        const isFileSqlite = target.mode === "sqlite-local" || target.mode === "sqlite-tmp";
        const schemaPromise = ensureSchemaAndSeed(client, isFileSqlite);
        await schemaPromise;

        globalForStore.__campuspulseSqliteClient = client;
        globalForStore.__campuspulseSqliteUrl = target.url;
        globalForStore.__campuspulseActiveMode = target.mode;
        globalForStore.__campuspulseSchemaPromise = schemaPromise;
        return client;
      } catch {
        continue;
      }
    }

    globalForStore.__campuspulseActiveMode = "memory-fallback";
    return null;
  })();

  try {
    return await globalForStore.__campuspulseInitPromise;
  } finally {
    globalForStore.__campuspulseInitPromise = undefined;
  }
}

function rowToStudent(row: Record<string, unknown>): StudentProfileInput {
  let manualSkillIds: string[] = [];
  if (typeof row.manual_skills_json === "string" && row.manual_skills_json) {
    try {
      manualSkillIds = JSON.parse(row.manual_skills_json) as string[];
    } catch {
      manualSkillIds = [];
    }
  }

  return {
    id: String(row.id),
    name: String(row.name),
    email: row.email ? String(row.email) : undefined,
    branch: String(row.branch),
    semester: Number(row.semester),
    cgpa: Number(row.cgpa),
    activeBacklogs: Number(row.active_backlogs),
    targetRole: String(row.target_role) as RoleId,
    dsaLevel: Number(row.dsa_level),
    mockInterviewAvg:
      row.mock_interview_avg === null || row.mock_interview_avg === undefined
        ? null
        : Number(row.mock_interview_avg),
    resumeText: String(row.resume_text),
    manualSkillIds,
  };
}

function rowToDrive(row: Record<string, unknown>): PlacementDrive {
  let allowedBranches = ["CSE", "ISE", "AI&DS", "ECE"];
  if (typeof row.allowed_branches_json === "string" && row.allowed_branches_json) {
    try {
      allowedBranches = JSON.parse(row.allowed_branches_json) as string[];
    } catch {
      allowedBranches = ["CSE", "ISE", "AI&DS", "ECE"];
    }
  }

  return {
    id: String(row.id),
    companyName: String(row.company_name),
    roleTitle: String(row.role_title),
    roleId: String(row.role_id) as RoleId,
    packageLpa: Number(row.package_lpa),
    minCgpa: Number(row.min_cgpa),
    maxBacklogs: Number(row.max_backlogs),
    minReadiness: Number(row.min_readiness),
    allowedBranches,
    driveDate: String(row.drive_date),
    location: String(row.location),
  };
}

export async function getDatabaseHealth(): Promise<{
  storageMode: StorageMode;
  studentCount: number;
  driveCount: number;
}> {
  const [students, drives] = await Promise.all([listCohortStudents(), listPlacementDrives()]);
  return {
    storageMode: getStorageMode(),
    studentCount: students.length,
    driveCount: drives.length,
  };
}

export async function listCohortStudents(): Promise<StudentProfileInput[]> {
  try {
    const client = await getSqliteClient();
    if (client) {
      const res = await client.execute("SELECT * FROM student_profiles ORDER BY updated_at DESC");
      return res.rows.map((r) => rowToStudent(r as unknown as Record<string, unknown>));
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }
  return getMemoryFallback().students;
}

export async function upsertCohortStudent(student: StudentProfileInput): Promise<StudentProfileInput> {
  const id = student.id || `stu-${crypto.randomUUID()}`;
  const normalized: StudentProfileInput = { ...student, id };
  const now = new Date().toISOString();

  try {
    const client = await getSqliteClient();
    if (client) {
      await client.execute({
        sql: `INSERT INTO student_profiles (
          id, name, email, branch, semester, cgpa, active_backlogs, target_role,
          dsa_level, mock_interview_avg, resume_text, manual_skills_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          email = excluded.email,
          branch = excluded.branch,
          semester = excluded.semester,
          cgpa = excluded.cgpa,
          active_backlogs = excluded.active_backlogs,
          target_role = excluded.target_role,
          dsa_level = excluded.dsa_level,
          mock_interview_avg = COALESCE(excluded.mock_interview_avg, student_profiles.mock_interview_avg),
          resume_text = excluded.resume_text,
          manual_skills_json = excluded.manual_skills_json,
          updated_at = excluded.updated_at`,
        args: [
          id,
          normalized.name,
          normalized.email ?? null,
          normalized.branch,
          normalized.semester,
          normalized.cgpa,
          normalized.activeBacklogs,
          normalized.targetRole,
          normalized.dsaLevel,
          normalized.mockInterviewAvg ?? null,
          normalized.resumeText,
          JSON.stringify(normalized.manualSkillIds ?? []),
          now,
        ],
      });
      return normalized;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  const store = getMemoryFallback();
  const idx = store.students.findIndex((s) => s.id === id);
  if (idx >= 0) store.students[idx] = normalized;
  else store.students.unshift(normalized);
  return normalized;
}

export async function listPlacementDrives(): Promise<PlacementDrive[]> {
  try {
    const client = await getSqliteClient();
    if (client) {
      const res = await client.execute("SELECT * FROM placement_drives ORDER BY created_at DESC");
      return res.rows.map((r) => rowToDrive(r as unknown as Record<string, unknown>));
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }
  return getMemoryFallback().drives;
}

export async function createPlacementDrive(drive: Omit<PlacementDrive, "id">): Promise<PlacementDrive> {
  const created: PlacementDrive = { ...drive, id: `drive-${crypto.randomUUID()}` };
  const now = new Date().toISOString();

  try {
    const client = await getSqliteClient();
    if (client) {
      await client.execute({
        sql: `INSERT INTO placement_drives (
          id, company_name, role_title, role_id, package_lpa, min_cgpa,
          max_backlogs, min_readiness, allowed_branches_json, drive_date, location, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          created.id,
          created.companyName,
          created.roleTitle,
          created.roleId,
          created.packageLpa,
          created.minCgpa,
          created.maxBacklogs,
          created.minReadiness,
          JSON.stringify(created.allowedBranches),
          created.driveDate,
          created.location,
          now,
        ],
      });
      return created;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  getMemoryFallback().drives.unshift(created);
  return created;
}

export async function updatePlacementDrive(
  id: string,
  updates: Omit<PlacementDrive, "id">
): Promise<PlacementDrive | null> {
  const updated: PlacementDrive = { ...updates, id };
  try {
    const client = await getSqliteClient();
    if (client) {
      const res = await client.execute({
        sql: `UPDATE placement_drives SET
          company_name = ?, role_title = ?, role_id = ?, package_lpa = ?,
          min_cgpa = ?, max_backlogs = ?, min_readiness = ?,
          allowed_branches_json = ?, drive_date = ?, location = ?
          WHERE id = ?`,
        args: [
          updated.companyName,
          updated.roleTitle,
          updated.roleId,
          updated.packageLpa,
          updated.minCgpa,
          updated.maxBacklogs,
          updated.minReadiness,
          JSON.stringify(updated.allowedBranches),
          updated.driveDate,
          updated.location,
          id,
        ],
      });
      return res.rowsAffected > 0 ? updated : null;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  const store = getMemoryFallback();
  const idx = store.drives.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  store.drives[idx] = updated;
  return updated;
}

export async function deletePlacementDrive(id: string): Promise<boolean> {
  try {
    const client = await getSqliteClient();
    if (client) {
      const res = await client.execute({
        sql: "DELETE FROM placement_drives WHERE id = ?",
        args: [id],
      });
      return res.rowsAffected > 0;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  const store = getMemoryFallback();
  const before = store.drives.length;
  store.drives = store.drives.filter((d) => d.id !== id);
  return store.drives.length < before;
}

export async function deleteCohortStudent(id: string): Promise<boolean> {
  try {
    const client = await getSqliteClient();
    if (client) {
      const res = await client.execute({
        sql: "DELETE FROM student_profiles WHERE id = ?",
        args: [id],
      });
      return res.rowsAffected > 0;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  const store = getMemoryFallback();
  const before = store.students.length;
  store.students = store.students.filter((s) => s.id !== id);
  return store.students.length < before;
}

export async function saveReadinessAnalysis(
  studentId: string,
  result: ReadinessResult
): Promise<void> {
  const id = `an-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  try {
    const client = await getSqliteClient();
    if (client) {
      await client.execute({
        sql: `INSERT INTO readiness_analyses (id, student_id, role_id, total_score, tier, payload_json, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [id, studentId, result.roleId, result.totalScore, result.tier, JSON.stringify(result), now],
      });
      return;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  getMemoryFallback().analyses.unshift({ id, studentId, result, createdAt: now });
}

export async function saveInterviewAttempt(
  studentId: string,
  result: InterviewEvaluationResult
): Promise<void> {
  const id = `iv-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  try {
    const client = await getSqliteClient();
    if (client) {
      await client.execute({
        sql: `INSERT INTO interview_attempts (
          id, student_id, question_id, role_id, total_score, evaluation_mode, payload_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          studentId,
          result.questionId,
          result.roleId,
          result.totalScore,
          result.evaluationMode,
          JSON.stringify(result),
          now,
        ],
      });
      const avgRes = await client.execute({
        sql: "SELECT AVG(total_score) as avg_score FROM interview_attempts WHERE student_id = ?",
        args: [studentId],
      });
      const avgScore = Number(avgRes.rows[0]?.avg_score ?? result.totalScore);
      await client.execute({
        sql: "UPDATE student_profiles SET mock_interview_avg = ?, updated_at = ? WHERE id = ? OR name = ?",
        args: [Math.round(avgScore), now, studentId, studentId],
      });
      return;
    }
  } catch {
    globalForStore.__campuspulseActiveMode = "memory-fallback";
  }

  const store = getMemoryFallback();
  store.interviews.unshift({ id, studentId, result, createdAt: now });
  const stuAttempts = store.interviews.filter((i) => i.studentId === studentId);
  const avg = Math.round(
    stuAttempts.reduce((acc, i) => acc + i.result.totalScore, 0) / Math.max(1, stuAttempts.length)
  );
  const targetStu = store.students.find((s) => s.id === studentId || s.name === studentId);
  if (targetStu) targetStu.mockInterviewAvg = avg;
}
