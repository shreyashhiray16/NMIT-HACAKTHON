import { beforeAll, describe, expect, it } from "vitest";
import { extractJsonFromLlmText } from "@/lib/ai/llmAdapter";
import { checkRateLimit, extractClientKey } from "@/lib/api/rateLimit";
import { requireTpoAdmin } from "@/lib/api/tpoAuth";
import { POST as analyzePost } from "./analyze/route";
import { GET as healthGet } from "./health/route";
import { GET as interviewGet, POST as interviewPost } from "./interview/route";
import { POST as parseResumePost } from "./parse-resume/route";
import { POST as roadmapPost } from "./roadmap/route";
import {
  DELETE as tpoDrivesDelete,
  PATCH as tpoDrivesPatch,
  POST as tpoDrivesPost,
} from "./tpo/drives/route";
import { GET as tpoOverviewGet } from "./tpo/overview/route";
import { POST as tpoAuthPost } from "./tpo/auth/route";
import {
  DELETE as tpoStudentsDelete,
  POST as tpoStudentsPost,
} from "./tpo/students/route";

describe("API Route Integration", () => {
  beforeAll(() => {
    process.env.SQLITE_DB_PATH = ":memory:";
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TPO_ADMIN_PASSWORD;
  });
  it("GET /api/health reports operational status", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  it("POST /api/analyze validates schema and returns readiness + drive matches", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Student",
        branch: "CSE",
        semester: 7,
        cgpa: 8.1,
        activeBacklogs: 0,
        targetRole: "fullstack",
        dsaLevel: 3,
        resumeText: "SKILLS\nJavaScript, TypeScript, React, SQL\nPROJECTS\n- Built React & SQL portal reducing query time by 35%.",
      }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.readiness.totalScore).toBeGreaterThan(40);
    expect(body.driveMatches.length).toBeGreaterThan(0);
  });

  it("POST /api/analyze rejects invalid payloads with 400", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", cgpa: 999 }),
    });
    const res = await analyzePost(req);
    expect(res.status).toBe(400);
  });

  it("creates a fresh cohort record instead of allowing a submitted ID to overwrite one", async () => {
    const res = await analyzePost(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "client-selected-existing-id",
          name: "New Cohort Candidate",
          branch: "CSE",
          semester: 7,
          cgpa: 8.1,
          activeBacklogs: 0,
          targetRole: "sde",
          dsaLevel: 3,
          resumeText: "SKILLS\nJava, SQL",
          saveToCohort: true,
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.savedProfile.id).not.toBe("client-selected-existing-id");
    expect(body.savedProfile.id).toMatch(/^stu-/);
  });

  it("POST /api/parse-resume rejects invalid PDF signatures cleanly", async () => {
    const form = new FormData();
    const fakePdf = new File(["NOT_A_REAL_PDF_CONTENT"], "fake.pdf", {
      type: "application/pdf",
    });
    form.append("file", fakePdf);
    const req = new Request("http://localhost/api/parse-resume", {
      method: "POST",
      body: form,
    });
    const res = await parseResumePost(req);
    expect(res.status).toBe(422);
  });

  it("POST /api/roadmap returns dependency-ordered sprint weeks", async () => {
    const req = new Request("http://localhost/api/roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "data_ml",
        weeklyHours: 8,
        resumeText: "SKILLS\nPython",
      }),
    });
    const res = await roadmapPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.roadmap.weeks.length).toBeGreaterThan(0);
    expect(body.roadmap.fifteenDayPlan).toHaveLength(15);
    expect(body.roadmap.fifteenDayPlan[0].dayNumber).toBe(1);
    expect(body.roadmap.fifteenDayPlan[14].dayNumber).toBe(15);
  });

  it("GET & POST /api/interview evaluate answers reliably", async () => {
    const getRes = await interviewGet(
      new Request("http://localhost/api/interview?role=sde&type=technical")
    );
    expect(getRes.status).toBe(200);
    const { question } = await getRes.json();

    const postRes = await interviewPost(
      new Request("http://localhost/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          roleId: "sde",
          answerText:
            "First I would use EXPLAIN ANALYZE to inspect the query plan. Adding a composite B-Tree index speeds up reads, though writes incur extra overhead.",
        }),
      })
    );
    expect(postRes.status).toBe(200);
    const body = await postRes.json();
    expect(body.evaluation.totalScore).toBeGreaterThan(30);
  });

  it("GET /api/tpo/overview returns cohort metrics and drive matches", async () => {
    const res = await tpoOverviewGet(
      new Request("http://localhost/api/tpo/overview?branch=ALL&driveId=drive-01")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.overview.totalStudents).toBeGreaterThan(10);
    expect(body.selectedDriveMatches.length).toBe(body.overview.totalStudents);
  });

  it("protects TPO data with a signed admin session when configured", async () => {
    const previousPassword = process.env.TPO_ADMIN_PASSWORD;
    const adminPassword = "test-only-admin-secret-with-32-chars";
    process.env.TPO_ADMIN_PASSWORD = adminPassword;

    try {
      const request = new Request("http://localhost/api/tpo/overview");
      expect((await tpoOverviewGet(request)).status).toBe(401);
      expect(
        (
          await tpoDrivesPost(
            new Request("http://localhost/api/tpo/drives", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({}),
            })
          )
        ).status
      ).toBe(401);

      const invalidLogin = await tpoAuthPost(
        new Request("http://localhost/api/tpo/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: "wrong-password" }),
        })
      );
      expect(invalidLogin.status).toBe(401);

      const login = await tpoAuthPost(
        new Request("http://localhost/api/tpo/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: adminPassword }),
        })
      );
      expect(login.status).toBe(200);
      const cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
      expect(cookie).toContain("campuspulse_tpo_session=");

      const authorized = await tpoOverviewGet(
        new Request("http://localhost/api/tpo/overview", {
          headers: { Cookie: cookie },
        })
      );
      expect(authorized.status).toBe(200);

      const tampered = await tpoOverviewGet(
        new Request("http://localhost/api/tpo/overview", {
          headers: { Cookie: `${cookie}tampered` },
        })
      );
      expect(tampered.status).toBe(401);
    } finally {
      if (previousPassword === undefined) delete process.env.TPO_ADMIN_PASSWORD;
      else process.env.TPO_ADMIN_PASSWORD = previousPassword;
    }
  });

  it("fails closed in production when the TPO password is missing", async () => {
    const previousPassword = process.env.TPO_ADMIN_PASSWORD;
    delete process.env.TPO_ADMIN_PASSWORD;

    try {
      const response = requireTpoAdmin(
        new Request("http://localhost/api/tpo/overview"),
        true
      );
      expect(response?.status).toBe(503);
    } finally {
      if (previousPassword === undefined) delete process.env.TPO_ADMIN_PASSWORD;
      else process.env.TPO_ADMIN_PASSWORD = previousPassword;
    }
  });

  it("uses the platform IP header and ignores caller-controlled forwarded chains", () => {
    expect(
      extractClientKey(
        new Request("http://localhost", {
          headers: {
            "x-real-ip": "203.0.113.7",
            "x-forwarded-for": "198.51.100.4, 10.0.0.2",
          },
        }),
        "test"
      )
    ).toBe("test:203.0.113.7");

    expect(
      extractClientKey(
        new Request("http://localhost", {
          headers: { "x-forwarded-for": "198.51.100.4, 10.0.0.2" },
        }),
        "test"
      )
    ).toBe("test:local");
  });

  it("persists new drives and students in SQLite across requests", async () => {
    const driveRes = await tpoDrivesPost(
      new Request("http://localhost/api/tpo/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: "SQLite Corp",
          roleTitle: "Backend Engineer",
          roleId: "sde",
          packageLpa: 11.5,
          minCgpa: 7.0,
          maxBacklogs: 0,
          minReadiness: 65,
          allowedBranches: ["CSE", "ISE"],
          driveDate: "2027-02-01",
          location: "Bengaluru",
        }),
      })
    );
    expect(driveRes.status).toBe(201);

    const stuRes = await tpoStudentsPost(
      new Request("http://localhost/api/tpo/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "SQLite Student",
          branch: "CSE",
          semester: 7,
          cgpa: 8.3,
          activeBacklogs: 0,
          targetRole: "sde",
          dsaLevel: 4,
          resumeText: "SKILLS\nJava, SQL, Git",
        }),
      })
    );
    expect(stuRes.status).toBe(201);

    const overviewRes = await tpoOverviewGet(
      new Request("http://localhost/api/tpo/overview?branch=ALL")
    );
    const overviewBody = await overviewRes.json();
    expect(
      overviewBody.overview.drives.some((d: { companyName: string }) => d.companyName === "SQLite Corp")
    ).toBe(true);
    expect(
      overviewBody.overview.students.some((s: { name: string }) => s.name === "SQLite Student")
    ).toBe(true);
  });

  it("returns 400 instead of 500 on malformed JSON bodies", async () => {
    const badReq = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    const res = await analyzePost(badReq);
    expect(res.status).toBe(400);
  });

  it("handles null optional fields and invalid interview query params gracefully", async () => {
    const analyzeReq = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: null,
        name: "Null Fields User",
        email: null,
        branch: "CSE",
        semester: 7,
        cgpa: 7.9,
        activeBacklogs: 0,
        targetRole: "sde",
        dsaLevel: 3,
        resumeText: "Java, SQL",
        manualSkillIds: null,
        mockInterviewAvg: null,
      }),
    });
    const analyzeRes = await analyzePost(analyzeReq);
    expect(analyzeRes.status).toBe(200);

    const ivGetRes = await interviewGet(
      new Request("http://localhost/api/interview?role=unknown_role&type=invalid_type")
    );
    expect(ivGetRes.status).toBe(200);
    const ivBody = await ivGetRes.json();
    expect(ivBody.poolCount).toBeGreaterThan(0);
  });

  it("extracts JSON cleanly even when wrapped in markdown code fences", () => {
    const fenced = "```json\n{\"strengths\":[\"Good\"],\"improvements\":[\"More metrics\"]}\n```";
    const parsed = extractJsonFromLlmText(fenced) as { strengths: string[] };
    expect(parsed.strengths).toEqual(["Good"]);
  });

  it("supports PATCH/DELETE on drives, DELETE on students, and sliding-window rate limits", async () => {
    const createdRes = await tpoDrivesPost(
      new Request("http://localhost/api/tpo/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: "TempDrive Inc",
          roleTitle: "QA Engineer",
          roleId: "sde",
          packageLpa: 9,
          minCgpa: 6.5,
          maxBacklogs: 0,
          minReadiness: 60,
          allowedBranches: ["CSE", "MECH"],
          driveDate: "2027-03-01",
          location: "Pune",
        }),
      })
    );
    const { drive } = await createdRes.json();

    const patchRes = await tpoDrivesPatch(
      new Request("http://localhost/api/tpo/drives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...drive, packageLpa: 12 }),
      })
    );
    expect(patchRes.status).toBe(200);
    expect((await patchRes.json()).drive.packageLpa).toBe(12);

    const delDriveRes = await tpoDrivesDelete(
      new Request(`http://localhost/api/tpo/drives?id=${drive.id}`, { method: "DELETE" })
    );
    expect(delDriveRes.status).toBe(200);

    const stuRes = await tpoStudentsPost(
      new Request("http://localhost/api/tpo/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Temp Mech Student",
          branch: "MECH",
          semester: 7,
          cgpa: 7.5,
          activeBacklogs: 0,
          targetRole: "product_analyst",
          dsaLevel: 2,
          resumeText: "SQL, Excel",
        }),
      })
    );
    const { student } = await stuRes.json();
    const delStuRes = await tpoStudentsDelete(
      new Request(`http://localhost/api/tpo/students?id=${student.id}`, { method: "DELETE" })
    );
    expect(delStuRes.status).toBe(200);

    expect(checkRateLimit("test-bucket", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test-bucket", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test-bucket", 2, 60_000).allowed).toBe(false);

    const badJsonRes = await analyzePost(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{not-valid-json",
      })
    );
    expect(badJsonRes.status).toBe(400);
  });
});
