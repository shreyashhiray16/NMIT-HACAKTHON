import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AppErrorBoundary from "@/app/error";
import MockInterviewPage from "@/app/interview/page";
import NotFoundPage from "@/app/not-found";
import AdaptiveRoadmapPage from "@/app/roadmap/page";
import StudentWorkspacePage from "@/app/student/page";
import TpoCommandCenterPage from "@/app/tpo/page";
import { HorizontalBarList, ReadinessGauge, TrajectoryLineChart } from "./Charts";
import { StudentProvider } from "./StudentContext";
import { sanitizeCsvCell } from "@/lib/ui/badges";

describe("UI Components SSR Rendering", () => {
  it("renders ReadinessGauge with accessible ARIA score label", () => {
    const html = renderToStaticMarkup(
      React.createElement(ReadinessGauge, { score: 82, tier: "Placement-Ready" })
    );
    expect(html).toContain("82");
    expect(html).toContain("Placement-Ready");
    expect(html).toContain('role="img"');
  });

  it("renders HorizontalBarList and TrajectoryLineChart cleanly", () => {
    const barsHtml = renderToStaticMarkup(
      React.createElement(HorizontalBarList, {
        items: [{ label: "Skill Coverage", value: 75, max: 100 }],
      })
    );
    expect(barsHtml).toContain("Skill Coverage");
    expect(barsHtml).toContain("75%");

    const chartHtml = renderToStaticMarkup(
      React.createElement(TrajectoryLineChart, {
        points: [
          { label: "Now", score: 45 },
          { label: "Wk 1", score: 62 },
        ],
      })
    );
    expect(chartHtml).toContain("Wk 1");
    expect(chartHtml).toContain("62");
  });

  it("renders NotFoundPage and AppErrorBoundary fallback UIs", () => {
    const notFoundHtml = renderToStaticMarkup(React.createElement(NotFoundPage));
    expect(notFoundHtml).toContain("404");
    expect(notFoundHtml).toContain("Student Workspace");

    const errorHtml = renderToStaticMarkup(
      React.createElement(AppErrorBoundary, {
        error: new Error("Sample failure"),
        reset: () => {},
      })
    );
    expect(errorHtml).toContain("Sample failure");
    expect(errorHtml).toContain("Reset Saved Profile");
  });

  it("renders all workspace pages cleanly inside StudentProvider", () => {
    const studentHtml = renderToStaticMarkup(
      React.createElement(StudentProvider, null, React.createElement(StudentWorkspacePage))
    );
    expect(studentHtml).toContain("Analyze Readiness");
    expect(studentHtml).toContain("Save to Cohort");

    const roadmapHtml = renderToStaticMarkup(
      React.createElement(StudentProvider, null, React.createElement(AdaptiveRoadmapPage))
    );
    expect(roadmapHtml).toContain("15-Day Implementation Plan");
    expect(roadmapHtml).toContain("Weekly DAG Sprints");

    const interviewHtml = renderToStaticMarkup(
      React.createElement(StudentProvider, null, React.createElement(MockInterviewPage))
    );
    expect(interviewHtml).toContain("Hybrid Mock Interview Coach");

    const tpoHtml = renderToStaticMarkup(
      React.createElement(StudentProvider, null, React.createElement(TpoCommandCenterPage))
    );
    expect(tpoHtml).toContain("Add Drive");
    expect(tpoHtml).toContain("Shortlist CSV");
    expect(tpoHtml).toContain("Cohort CSV");
  });

  it("handles zero-max bar charts and neutralizes CSV formula prefixes safely", () => {
    const zeroHtml = renderToStaticMarkup(
      React.createElement(HorizontalBarList, {
        items: [{ label: "Empty Cohort", value: 0, max: 0 }],
      })
    );
    expect(zeroHtml).toContain("width:0%");

    expect(sanitizeCsvCell("=CMD('calc')")).toBe(`"'=CMD('calc')"`);
    expect(sanitizeCsvCell("Diya \"Dev\" Nair")).toBe(`"Diya ""Dev"" Nair"`);
  });
});
