import { describe, expect, it } from "vitest";
import { joinPageReport, joinPath, pageReportRequests } from "./page-report";

const days = { start: "2026-10-28", end: "2026-11-25" };
const ga = (metric: string, rows: [string, number][]) => ({
  dimensionHeaders: [{ name: "landingPage" }],
  metricHeaders: [{ name: metric }],
  rows: rows.map(([path, v]) => ({
    dimensionValues: [{ value: path }],
    metricValues: [{ value: String(v) }],
  })),
});

describe("pageReportRequests", () => {
  it("asks for visits, then signups and sales when chosen, then revenue", () => {
    const parts = pageReportRequests(days, {
      signupEvent: "sign_up",
      saleEvent: null,
      salePage: "/thanks",
    });
    expect(parts.map((p) => p.part)).toEqual(["visits", "signups", "sales", "revenue"]);
    expect(parts[2]!.request.metrics).toEqual([{ name: "screenPageViews" }]);
    expect(parts[0]!.request.dateRanges).toEqual([
      { startDate: "2026-10-28", endDate: "2026-11-25" },
    ]);
    expect(
      pageReportRequests(days, { signupEvent: null, saleEvent: null, salePage: null }).map(
        (p) => p.part,
      ),
    ).toEqual(["visits", "revenue"]);
  });
});

describe("joinPath", () => {
  it("writes a landing page like Search Console's pages are written", () => {
    expect(joinPath("/pricing/")).toBe("/pricing");
    expect(joinPath("/")).toBe("/");
    expect(joinPath("/a%20b?x=1")).toBe("/a b");
    expect(joinPath("(not set)")).toBe("(not set)");
  });
});

describe("joinPageReport", () => {
  const goals = { signupEvent: "sign_up", saleEvent: "purchase", salePage: null };
  const search = [
    { page: "https://example.com/pricing/", clicks: 40, impressions: 1000, position: 6 },
    { page: "https://example.com/blog/ga4", clicks: 90, impressions: 3000, position: 4 },
  ];
  const parts = {
    visits: {
      dimensionHeaders: [{ name: "landingPage" }],
      metricHeaders: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
      rows: [
        {
          dimensionValues: [{ value: "/pricing" }],
          metricValues: [{ value: "30" }, { value: "40" }, { value: "30" }],
        },
        {
          dimensionValues: [{ value: "/blog/ga4" }],
          metricValues: [{ value: "70" }, { value: "80" }, { value: "20" }],
        },
        {
          dimensionValues: [{ value: "/old" }],
          metricValues: [{ value: "5" }, { value: "5" }, { value: "1" }],
        },
      ],
    },
    signups: ga("eventCount", [["/pricing", 6]]),
    sales: ga("eventCount", [["/pricing", 2]]),
    revenue: ga("purchaseRevenue", [["/pricing", 98]]),
  };

  it("joins both sides by path, busiest in Google first", () => {
    const r = joinPageReport(search, parts, goals, "example.com", { limit: 10 });
    expect(r.pagesInAll).toBe(3);
    expect(r.rows[0]).toEqual({
      page: "/blog/ga4",
      google: { clicks: 90, seen: 3000, clickRatePercent: 3, position: 4 },
      visitsFromGoogle: { visitors: 70, sessions: 80, engagedPercent: 25 },
      signups: 0,
      sales: 0,
      revenue: 0,
      signupsPer100Visitors: 0,
    });
    expect(r.rows[1]).toMatchObject({
      page: "/pricing",
      signups: 6,
      sales: 2,
      revenue: 98,
      signupsPer100Visitors: 20,
    });
    // A page with Google visitors but no Search Console row still shows, without Google's numbers.
    expect(r.rows[2]).toMatchObject({ page: "/old", google: null });
  });

  it("sorts by signups, and narrows to one page", () => {
    const bySignups = joinPageReport(search, parts, goals, "example.com", {
      limit: 10,
      sort: "signups",
    });
    expect(bySignups.rows[0]!.page).toBe("/pricing");
    const one = joinPageReport(search, parts, goals, "example.com", {
      limit: 10,
      page: "https://example.com/pricing",
    });
    expect(one.rows.map((x) => x.page)).toEqual(["/pricing"]);
  });

  it("leaves signups and sales out when none is chosen", () => {
    const r = joinPageReport(
      search,
      { visits: parts.visits },
      { signupEvent: null, saleEvent: null, salePage: null },
      "example.com",
      {
        limit: 1,
      },
    );
    expect(r.rows[0]).toMatchObject({
      signups: null,
      sales: null,
      revenue: null,
      signupsPer100Visitors: null,
    });
  });
});
