import { describe, expect, it } from "vitest";
import {
  analyticsAnswer,
  analyticsRequest,
  breakdownValue,
  checkAnalytics,
  checkSearch,
  fieldMenu,
  searchAnswer,
  searchRequest,
  SEARCH_FETCH_ROWS,
} from "./fields";

const days = { start: "2026-11-01", end: "2026-11-28" };
const before = { start: "2026-10-04", end: "2026-10-31" };

describe("checkAnalytics", () => {
  it("accepts a normal question and names what's wrong with others", () => {
    expect(checkAnalytics({ breakdowns: ["channel"], measures: ["visitors"] })).toBeNull();
    expect(checkAnalytics({ breakdowns: [], measures: [] })).toMatch(/at least one measure/);
    expect(
      checkAnalytics({ breakdowns: ["day", "page", "country", "device"], measures: ["visitors"] }),
    ).toMatch(/At most 3 breakdowns/);
    expect(
      checkAnalytics({
        breakdowns: [],
        measures: ["visitors"],
        filters: [{ field: "page", match: "is" }],
      }),
    ).toMatch(/needs a value/);
    expect(
      checkAnalytics({
        breakdowns: [],
        measures: ["visitors"],
        filters: [{ field: "page", match: "pattern", value: "(" }],
      }),
    ).toMatch(/isn't a valid pattern/);
    expect(
      checkAnalytics({
        breakdowns: ["page"],
        measures: ["avg_time_seconds"],
        sort: { by: "avg_time_seconds" },
      }),
    ).toMatch(/can't be sorted/);
    expect(
      checkAnalytics({ breakdowns: ["page"], measures: ["visitors"], sort: { by: "country" } }),
    ).toMatch(/breakdown you asked for/);
  });
});

describe("analyticsRequest", () => {
  it("maps plain names to GA4's own, with filters, a minimum and the sort", () => {
    const r = analyticsRequest(
      {
        breakdowns: ["landing_page", "device"],
        measures: ["visitors", "avg_time_seconds", "engagement_rate"],
        filters: [
          { field: "country", match: "is", value: "Germany" },
          { field: "page", match: "not_contains", value: "/admin" },
          { field: "event", match: "one_of", values: ["sign_up", "login"] },
        ],
        minimum: { measure: "visitors", atLeast: 10 },
        limit: 20,
      },
      days,
      null,
    );
    expect(r.dimensions).toEqual([{ name: "landingPage" }, { name: "deviceCategory" }]);
    // avg. time needs engagement time and visitors; visitors isn't asked twice.
    expect(r.metrics).toEqual([
      { name: "activeUsers" },
      { name: "userEngagementDuration" },
      { name: "engagementRate" },
    ]);
    expect(r.dimensionFilter?.andGroup?.expressions).toHaveLength(3);
    expect(r.dimensionFilter?.andGroup?.expressions?.[1]).toEqual({
      notExpression: {
        filter: {
          fieldName: "pagePath",
          stringFilter: { matchType: "CONTAINS", value: "/admin", caseSensitive: false },
        },
      },
    });
    expect(r.metricFilter?.filter?.fieldName).toBe("activeUsers");
    expect(r.orderBys).toEqual([{ metric: { metricName: "activeUsers" }, desc: true }]);
    expect(r.limit).toBe(20);
    expect(r.dateRanges).toEqual([
      { startDate: "2026-11-01", endDate: "2026-11-28", name: "current" },
    ]);
  });

  it("asks for both periods and more rows to compare, and keeps one time breakdown in order", () => {
    const r = analyticsRequest(
      { breakdowns: ["day"], measures: ["visitors"], limit: 30 },
      days,
      before,
    );
    expect(r.dateRanges).toHaveLength(2);
    expect(r.limit).toBe(90);
    expect(r.orderBys).toEqual([{ dimension: { dimensionName: "date" }, desc: false }]);
  });
});

describe("breakdownValue", () => {
  it("writes GA4's dates, months and weeks plainly", () => {
    expect(breakdownValue("day", "20261128")).toBe("2026-11-28");
    expect(breakdownValue("month", "202611")).toBe("2026-11");
    expect(breakdownValue("week", "202648")).toBe("2026-W48");
    expect(breakdownValue("country", "Germany")).toBe("Germany");
  });
});

describe("analyticsAnswer", () => {
  const response = {
    dimensionHeaders: [{ name: "sessionDefaultChannelGroup" }, { name: "dateRange" }],
    metricHeaders: [
      { name: "activeUsers" },
      { name: "userEngagementDuration" },
      { name: "engagementRate" },
    ],
    rows: [
      {
        dimensionValues: [{ value: "Organic Search" }, { value: "current" }],
        metricValues: [{ value: "100" }, { value: "6000" }, { value: "0.554" }],
      },
      {
        dimensionValues: [{ value: "Direct" }, { value: "current" }],
        metricValues: [{ value: "40" }, { value: "800" }, { value: "0.4" }],
      },
      {
        dimensionValues: [{ value: "Organic Search" }, { value: "previous" }],
        metricValues: [{ value: "80" }, { value: "4000" }, { value: "0.5" }],
      },
    ],
    rowCount: 3,
    totals: [
      {
        dimensionValues: [{ value: "RESERVED_TOTAL" }, { value: "current" }],
        metricValues: [{ value: "130" }, { value: "6800" }, { value: "0.52" }],
      },
    ],
    metadata: { subjectToThresholding: true },
  };

  it("joins the period before, computes avg. time and rates, and passes Google's notes on", () => {
    const a = analyticsAnswer(
      {
        breakdowns: ["channel"],
        measures: ["visitors", "avg_time_seconds", "engagement_rate"],
        compare: true,
      },
      response,
      true,
    );
    expect(a.rows[0]).toEqual({
      channel: "Organic Search",
      visitors: { now: 100, before: 80, change: 25 },
      avg_time_seconds: { now: 60, before: 50, change: 20 },
      engagement_rate: { now: 55.4, before: 50, change: 5.4 },
    });
    // Every row came back, so Direct had none before: 0, not unknown.
    expect(a.rows[1]!.visitors).toEqual({ now: 40, before: 0, change: null });
    expect(a.totals).toEqual({ visitors: 130, avg_time_seconds: 52, engagement_rate: 52 });
    expect(a.complete).toBe(true);
    expect(a.notes.join(" ")).toMatch(/thresholding/);
  });

  it("says when rows were cut off, and leaves an unmatched row unknown then", () => {
    const a = analyticsAnswer(
      { breakdowns: ["channel"], measures: ["visitors"], compare: true },
      { ...response, rowCount: 400 },
      true,
    );
    expect(a.complete).toBe(false);
    expect(a.rows[1]!.visitors).toEqual({ now: 40, before: null, change: null });
    expect(a.notes[0]).toMatch(/Google had 400 rows/);
  });
});

describe("Search Console questions", () => {
  it("checks filters and builds the request with the subdomain's page filter", () => {
    expect(
      checkSearch({
        breakdowns: ["search"],
        filters: [{ field: "search", match: "pattern", value: "[" }],
      }),
    ).toMatch(/valid pattern/);
    const r = searchRequest(
      {
        breakdowns: ["search", "country"],
        filters: [{ field: "search", match: "contains", value: "pricing" }],
        type: "image",
      },
      days,
      "^https://blog\\.example\\.com/",
    );
    expect(r.dimensions).toEqual(["query", "country"]);
    expect(r.type).toBe("image");
    expect(r.rowLimit).toBe(SEARCH_FETCH_ROWS);
    expect(r.dimensionFilterGroups?.[0]?.filters).toEqual([
      {
        dimension: "page",
        operator: "includingRegex",
        expression: "^https://blog\\.example\\.com/",
      },
      { dimension: "query", operator: "contains", expression: "pricing" },
    ]);
  });

  it("sorts by what was asked, adds click rate, and compares", () => {
    const a = searchAnswer(
      { breakdowns: ["search"], sort: { by: "seen" }, compare: true, limit: 2 },
      {
        rows: [
          { keys: ["simpledash"], clicks: 50, impressions: 100, position: 1.2 },
          { keys: ["ga4 dashboard"], clicks: 5, impressions: 900, position: 8.44 },
          { keys: ["rare"], clicks: 1, impressions: 3, position: 30 },
        ],
      },
      { rows: [{ keys: ["ga4 dashboard"], clicks: 2, impressions: 500, position: 11 }] },
    );
    expect(a.rows[0]).toEqual({
      search: "ga4 dashboard",
      clicks: { now: 5, before: 2, change: 150 },
      seen: { now: 900, before: 500, change: 80 },
      click_rate: { now: 0.6, before: 0.4 },
      position: { now: 8.4, before: 11 },
    });
    // Google sent every row the period before, so a search missing there had none.
    expect(a.rows[1]!.clicks).toEqual({ now: 50, before: 0, change: null });
    expect(a.notes.join(" ")).toMatch(/3 rows in all/);
  });
});

describe("fieldMenu", () => {
  it("lists every field with Google's own name", () => {
    const m = fieldMenu();
    expect(m.analytics.breakdowns.find((b) => b.name === "landing_page")?.google).toBe(
      "landingPage",
    );
    expect(m.analytics.measures.find((x) => x.name === "visitors")?.google).toBe("activeUsers");
    expect(m.search.breakdowns.map((b) => b.name)).toContain("result_type");
  });
});
