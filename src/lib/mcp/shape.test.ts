import { describe, expect, it } from "vitest";
import { change, resolveRange, resolveSite, topSearches } from "./shape";

const sites = [
  { id: "a", displayName: "Main", domain: "example.com", isActive: false },
  { id: "b", displayName: "Blog", domain: "blog.example.com", isActive: true },
];

describe("resolveSite", () => {
  it("takes the dashboard's site when none is named", () => {
    expect(resolveSite(sites, undefined)).toEqual({ site: sites[1] });
    expect(resolveSite([sites[0]!], "")).toEqual({ site: sites[0] });
  });

  it("finds a site by ID, address (with or without https and www) or name", () => {
    expect(resolveSite(sites, "a")).toEqual({ site: sites[0] });
    expect(resolveSite(sites, "https://www.example.com/pricing")).toEqual({ site: sites[0] });
    expect(resolveSite(sites, "blog")).toEqual({ site: sites[1] });
  });

  it("says why when it can't", () => {
    expect(resolveSite(sites, "other.com")).toHaveProperty("error");
    expect(resolveSite([], undefined)).toHaveProperty("error");
  });
});

describe("resolveRange", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  it("uses a preset, Last 7 days by default", () => {
    expect(resolveRange({}, "UTC", now)).toEqual({ range: "7d" });
    expect(resolveRange({ range: "12m" }, "UTC", now)).toEqual({ range: "12m" });
  });

  it("takes dates, in order, up to today", () => {
    expect(resolveRange({ start: "2026-11-01", end: "2026-11-10" }, "UTC", now)).toEqual({
      range: "2026-11-01..2026-11-10",
    });
    expect(resolveRange({ start: "2026-11-20", end: "2027-01-01" }, "UTC", now)).toEqual({
      range: "2026-11-20..2026-11-28",
    });
    expect(resolveRange({ start: "2026-11-05" }, "UTC", now)).toEqual({
      range: "2026-11-05..2026-11-05",
    });
  });

  it("refuses bad or future dates", () => {
    expect(resolveRange({ start: "Nov 1" }, "UTC", now)).toHaveProperty("error");
    expect(resolveRange({ start: "2027-01-01", end: "2027-01-02" }, "UTC", now)).toHaveProperty(
      "error",
    );
  });
});

describe("change and topSearches", () => {
  it("works out the % change, null with nothing before", () => {
    expect(change(12, 10)).toBe(20);
    expect(change(5, 0)).toBeNull();
  });

  it("adds up a search over the pages it showed", () => {
    const page = (path: string, clicks: number) => ({
      page: `https://example.com${path}`,
      path,
      label: path,
      clicks,
      impressions: 100,
      queries: [
        {
          query: "simple ga4",
          clicks,
          impressions: 50,
          position: 4,
          clicksThen: 1,
          positionThen: 5,
        },
      ],
    });
    expect(topSearches([page("/", 3), page("/docs", 2)])).toEqual([
      { query: "simple ga4", clicks: 5, impressions: 100, clicksBefore: 2, pages: ["/", "/docs"] },
    ]);
  });
});
