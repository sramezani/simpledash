import { describe, expect, it } from "vitest";
import { rangeWindow } from "@/lib/ga4/ranges";
import { sampleEventDetails, sampleNotes } from "./details";
import { sampleReports, wholeShares } from "./sample";

const now = new Date("2026-10-11T12:00:00Z");

describe("wholeShares", () => {
  it("gives whole parts that add up to the total", () => {
    expect(wholeShares(10, [1, 1, 1]).reduce((a, b) => a + b, 0)).toBe(10);
    expect(wholeShares(0, [1, 2])).toEqual([0, 0]);
    expect(wholeShares(5, [0, 0])).toEqual([0, 0]);
  });
});

describe("sampleEventDetails", () => {
  it("adds up to each event's count, in every range", () => {
    for (const range of ["today", "7d", "30d", "12m"] as const) {
      const window = rangeWindow(range, "UTC", now);
      const { current } = sampleReports(window, ["actions"]).actions.data;
      const details = sampleEventDetails(window);
      for (const [name, count] of Object.entries(current)) {
        const detail = details[name]!;
        const sum = (rows: { count: number }[]) => rows.reduce((a, r) => a + r.count, 0);
        expect(detail.count, `${range} ${name}`).toBe(count);
        expect(sum(detail.points), `${range} ${name} points`).toBe(count);
        expect(sum(detail.pages), `${range} ${name} pages`).toBe(count);
        expect(sum(detail.sources), `${range} ${name} sources`).toBe(count);
        expect(detail.missing).toBe(false);
      }
    }
  });

  it("gives an event its own breakdown only when it has one", () => {
    const details = sampleEventDetails(rangeWindow("30d", "UTC", now));
    expect(details.click?.extra?.rows[0]?.value).toBe("github.com");
    expect(details.sign_up?.extra).toBeNull();
  });
});

describe("sampleNotes", () => {
  it("puts the launch on the sample's monthly spike", () => {
    const [launch] = sampleNotes(rangeWindow("30d", "UTC", now));
    expect(launch?.day).toBe("2026-09-14");
  });
});
