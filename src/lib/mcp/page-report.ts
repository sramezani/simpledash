import type { protos } from "@google-analytics/data";
import { googleSearchFilter, readRows } from "@/lib/ga4/reports";
import { pageLabel, pagePath, type PageRow } from "@/lib/search-console/insights";

/**
 * page_report (docs/SPEC.md section 32.1): Search Console and GA4 side by side, per page.
 * Google's clicks, impressions and position for a page, next to GA4's visits from Google
 * search that started on it, and the signups, sales and revenue in those visits. Joined by
 * path. Pure, so it is tested.
 */

type RunReportRequest = protos.google.analytics.data.v1beta.IRunReportRequest;
type RunReportResponse = protos.google.analytics.data.v1beta.IRunReportResponse;
type FilterExpression = protos.google.analytics.data.v1beta.IFilterExpression;

const ROWS = 1000;

export type Goals = {
  signupEvent: string | null;
  saleEvent: string | null;
  salePage: string | null;
};
export type PageReportPart = "visits" | "signups" | "sales" | "revenue";

const exact = (fieldName: string, value: string): FilterExpression => ({
  filter: { fieldName, stringFilter: { matchType: "EXACT", value } },
});
const andGoogle = (more: FilterExpression): FilterExpression => ({
  andGroup: { expressions: [googleSearchFilter, more] },
});

/** The GA4 requests for the days, in order, with what each one is. */
export function pageReportRequests(
  days: { start: string; end: string },
  goals: Goals,
): { part: PageReportPart; request: RunReportRequest }[] {
  const base = {
    dateRanges: [{ startDate: days.start, endDate: days.end }],
    dimensions: [{ name: "landingPage" }],
    limit: ROWS,
  };
  const out: { part: PageReportPart; request: RunReportRequest }[] = [
    {
      part: "visits",
      request: {
        ...base,
        metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
        dimensionFilter: googleSearchFilter,
        orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      },
    },
  ];
  if (goals.signupEvent) {
    out.push({
      part: "signups",
      request: {
        ...base,
        metrics: [{ name: "eventCount" }],
        dimensionFilter: andGoogle(exact("eventName", goals.signupEvent)),
      },
    });
  }
  if (goals.saleEvent || goals.salePage) {
    out.push({
      part: "sales",
      request: {
        ...base,
        metrics: [{ name: goals.saleEvent ? "eventCount" : "screenPageViews" }],
        dimensionFilter: andGoogle(
          goals.saleEvent
            ? exact("eventName", goals.saleEvent)
            : exact("pagePath", goals.salePage!),
        ),
      },
    });
  }
  out.push({
    part: "revenue",
    request: {
      ...base,
      metrics: [{ name: "purchaseRevenue" }],
      dimensionFilter: googleSearchFilter,
    },
  });
  return out;
}

/** A landing page path as pagePath() writes one, so both sides join. */
export function joinPath(path: string): string {
  if (!path.startsWith("/")) return path;
  let p = path.split("?")[0]!;
  try {
    p = decodeURI(p);
  } catch {
    // Keep it encoded.
  }
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

const byPath = (response: RunReportResponse | undefined, metric: string) => {
  const out = new Map<string, number>();
  for (const r of response ? readRows(response) : []) {
    const key = joinPath(r.dims.landingPage ?? "");
    out.set(key, (out.get(key) ?? 0) + (r.metrics[metric] ?? 0));
  }
  return out;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export type PageReportRow = {
  page: string;
  google: {
    clicks: number;
    seen: number;
    clickRatePercent: number | null;
    position: number;
  } | null;
  visitsFromGoogle: { visitors: number; sessions: number; engagedPercent: number | null } | null;
  signups: number | null;
  sales: number | null;
  revenue: number | null;
  signupsPer100Visitors: number | null;
};

/** Search Console's pages joined with GA4's Google-search visits by path, busiest first. */
export function joinPageReport(
  search: PageRow[],
  ga: Partial<Record<PageReportPart, RunReportResponse>>,
  goals: Goals,
  domain: string | null,
  options: {
    limit: number;
    page?: string | null;
    sort?: "clicks" | "visitors" | "signups" | "sales";
  },
): { rows: PageReportRow[]; pagesInAll: number; revenueSeen: boolean } {
  const visitors = byPath(ga.visits, "activeUsers");
  const sessions = byPath(ga.visits, "sessions");
  const engaged = byPath(ga.visits, "engagedSessions");
  const signups = byPath(ga.signups, "eventCount");
  const sales = byPath(ga.sales, goals.saleEvent ? "eventCount" : "screenPageViews");
  const revenue = byPath(ga.revenue, "purchaseRevenue");
  const revenueSeen = [...revenue.values()].some((v) => v > 0);

  const google = new Map<string, { url: string; clicks: number; seen: number; weighted: number }>();
  for (const p of search) {
    const key = pagePath(p.page);
    const g = google.get(key) ?? { url: p.page, clicks: 0, seen: 0, weighted: 0 };
    g.clicks += p.clicks;
    g.seen += p.impressions;
    g.weighted += p.position * p.impressions;
    google.set(key, g);
  }

  const wanted = options.page
    ? joinPath(options.page.startsWith("/") ? options.page : pagePath(options.page))
    : null;
  const keys = [...new Set([...google.keys(), ...visitors.keys()])].filter(
    (key) => wanted === null || key === wanted,
  );
  const rows: PageReportRow[] = keys.map((key) => {
    const g = google.get(key);
    const v = visitors.get(key);
    const s = sessions.get(key) ?? 0;
    const signupCount = goals.signupEvent ? (signups.get(key) ?? 0) : null;
    return {
      page: g ? pageLabel(g.url, domain) : key,
      google: g
        ? {
            clicks: g.clicks,
            seen: g.seen,
            clickRatePercent: g.seen > 0 ? round1((g.clicks / g.seen) * 100) : null,
            position: g.seen > 0 ? round1(g.weighted / g.seen) : 0,
          }
        : null,
      visitsFromGoogle:
        v === undefined
          ? null
          : {
              visitors: v,
              sessions: s,
              engagedPercent: s > 0 ? round1(((engaged.get(key) ?? 0) / s) * 100) : null,
            },
      signups: signupCount,
      sales: goals.saleEvent || goals.salePage ? (sales.get(key) ?? 0) : null,
      revenue: revenueSeen ? Math.round((revenue.get(key) ?? 0) * 100) / 100 : null,
      signupsPer100Visitors: signupCount !== null && v ? round1((signupCount / v) * 100) : null,
    };
  });
  const sort = options.sort ?? "clicks";
  const value = (r: PageReportRow) =>
    sort === "clicks"
      ? (r.google?.clicks ?? 0)
      : sort === "visitors"
        ? (r.visitsFromGoogle?.visitors ?? 0)
        : sort === "signups"
          ? (r.signups ?? 0)
          : (r.sales ?? 0);
  rows.sort(
    (a, b) =>
      value(b) - value(a) ||
      (b.google?.seen ?? 0) - (a.google?.seen ?? 0) ||
      (b.visitsFromGoogle?.visitors ?? 0) - (a.visitsFromGoogle?.visitors ?? 0),
  );
  return { rows: rows.slice(0, options.limit), pagesInAll: rows.length, revenueSeen };
}
