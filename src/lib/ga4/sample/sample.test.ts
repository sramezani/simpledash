import { describe, expect, it } from "vitest";
import { rangeWindow } from "@/lib/ga4/ranges";
import { REPORTS } from "@/lib/ga4/reports";
import { sampleReports, SAMPLE_SALE_EVENT, SAMPLE_SIGNUP_EVENT } from "./sample";

describe("sampleReports", () => {
  const now = new Date("2026-10-11T12:00:00Z");

  it("gives every report for every range", () => {
    for (const range of ["7d", "30d", "12m"] as const) {
      const reports = sampleReports(rangeWindow(range, "UTC", now), REPORTS);
      for (const name of REPORTS) expect(reports[name].data, `${range} ${name}`).toBeTruthy();
    }
  });

  it("is deterministic and plausible", () => {
    const w = rangeWindow("7d", "UTC", now);
    const a = sampleReports(w, ["totals", "series"]);
    const b = sampleReports(w, ["totals", "series"]);
    expect(a).toEqual(b);
    expect(a.totals.data.current.visitors).toBeGreaterThan(500);
    expect(a.series.data.points).toHaveLength(7);
  });

  it("has 12 monthly points with sensible values", () => {
    const points = sampleReports(rangeWindow("12m", "UTC", now), ["series"]).series.data.points;
    expect(points).toHaveLength(12);
    for (const p of points) expect(p.visitors).toBeGreaterThan(1000);
  });

  it("counts the same signups and sales in every card", () => {
    for (const range of ["7d", "30d", "12m", "today"] as const) {
      const window = rangeWindow(range, "UTC", now);
      const r = sampleReports(window, [
        "actions",
        "goals_sources",
        "goals_landing",
        "first_goals",
        "goal_paths",
        "goal_days",
        "change_goals",
      ]);
      for (const event of [SAMPLE_SIGNUP_EVENT, SAMPLE_SALE_EVENT]) {
        const count = r.actions.data.current[event] ?? 0;
        const before = r.actions.data.previous[event] ?? 0;
        const sum = (rows: { events: Record<string, number> }[]) =>
          rows.reduce((a, row) => a + (row.events[event] ?? 0), 0);
        const name = `${range} ${event}`;
        expect(sum(r.goals_sources.data.rows), name).toBe(count);
        expect(sum(r.goals_landing.data.rows), name).toBe(count);
        expect(sum(r.first_goals.data.rows), name).toBe(count);
        expect(sum(r.goal_paths.data.rows), name).toBe(count);
        const days = r.goal_days.data.events[event]!;
        expect(days.sameDay + days.week + days.month + days.later, name).toBe(count);
        const cells = r.change_goals.data.rows;
        expect(
          cells.reduce((a, c) => a + (c.now[event] ?? 0), 0),
          name,
        ).toBe(count);
        expect(
          cells.reduce((a, c) => a + (c.then[event] ?? 0), 0),
          name,
        ).toBe(before);
      }
    }
  });
});
