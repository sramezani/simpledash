import type { protos } from "@google-analytics/data";
import { readRows } from "@/lib/ga4/reports";
import type { ScResponse } from "@/lib/search-console/reports";
import { change } from "./shape";

/**
 * The explore tools' menu (docs/SPEC.md section 32.1): which GA4 and Search Console fields an
 * assistant may ask for, in plain words, how a question becomes Google's request, and how
 * the answer becomes plain rows. Only names from this menu are ever sent to Google: never a
 * raw API name or query typed by an assistant. Pure, so it is tested.
 */

type RunReportRequest = protos.google.analytics.data.v1beta.IRunReportRequest;
type RunReportResponse = protos.google.analytics.data.v1beta.IRunReportResponse;
type FilterExpression = protos.google.analytics.data.v1beta.IFilterExpression;

// ── GA4 ──────────────────────────────────────────────────────────────────

type Breakdown = { api: string; about: string; time?: boolean };

export const GA4_BREAKDOWNS = {
  day: { api: "date", about: "The day.", time: true },
  week: { api: "isoYearIsoWeek", about: "The ISO week, e.g. 2026-W48.", time: true },
  month: { api: "yearMonth", about: "The month, e.g. 2026-11.", time: true },
  hour: { api: "hour", about: "The hour of the day, 00 to 23, in the site's time zone." },
  weekday: { api: "dayOfWeekName", about: "The day of the week." },
  source: {
    api: "sessionSource",
    about: "Where the visit came from: google, chatgpt.com, (direct)…",
  },
  medium: { api: "sessionMedium", about: "How it came: organic, referral, cpc, email, (none)…" },
  source_medium: {
    api: "sessionSourceMedium",
    about: "Source and medium together, e.g. google / organic.",
  },
  channel: {
    api: "sessionDefaultChannelGroup",
    about: "GA4's channel: Organic Search, Direct, Referral, Organic Social…",
  },
  campaign: { api: "sessionCampaignName", about: "The campaign (utm_campaign) of the visit." },
  first_source: {
    api: "firstUserSource",
    about: "Where the person first came from, ever (first user source).",
  },
  first_channel: {
    api: "firstUserDefaultChannelGroup",
    about: "The channel of the person's first visit.",
  },
  first_campaign: {
    api: "firstUserCampaignName",
    about: "The campaign of the person's first visit.",
  },
  landing_page: { api: "landingPage", about: "The page the visit started on (path, no query)." },
  page: { api: "pagePath", about: "A page viewed (path, no query)." },
  page_title: { api: "pageTitle", about: "The title of a page viewed." },
  host: { api: "hostName", about: "The host name, e.g. www.example.com." },
  country: { api: "country", about: "The visitor's country." },
  region: { api: "region", about: "The region or state." },
  city: { api: "city", about: "The city." },
  language: { api: "language", about: "The browser's language." },
  device: { api: "deviceCategory", about: "desktop, mobile or tablet." },
  browser: { api: "browser", about: "The browser." },
  system: { api: "operatingSystem", about: "The operating system." },
  new_or_returning: { api: "newVsReturning", about: "new or returning visitor." },
  event: { api: "eventName", about: "The GA4 event name, e.g. sign_up, form_submit, page_view." },
  key_event: {
    api: "isKeyEvent",
    about: "Whether the event is marked as a key event (true/false).",
  },
  link_domain: { api: "linkDomain", about: "The site an outbound click went to." },
  file_name: { api: "fileName", about: "The file of a download." },
  site_search_term: { api: "searchTerm", about: "What people searched for on the site." },
} as const satisfies Record<string, Breakdown>;

type MeasureKind = "count" | "percent" | "seconds" | "money" | "ratio";
type Measure = { api: string; about: string; kind: MeasureKind; uses?: readonly string[] };

export const GA4_MEASURES = {
  visitors: { api: "activeUsers", about: "People who visited (GA4 active users).", kind: "count" },
  new_visitors: { api: "newUsers", about: "People visiting for the first time.", kind: "count" },
  sessions: { api: "sessions", about: "Visits.", kind: "count" },
  engaged_sessions: {
    api: "engagedSessions",
    about: "Visits that lasted 10+ seconds, had 2+ page views or a key event.",
    kind: "count",
  },
  engagement_rate: {
    api: "engagementRate",
    about: "Engaged visits as a share of all visits, in %.",
    kind: "percent",
  },
  bounce_rate: { api: "bounceRate", about: "Visits that weren't engaged, in %.", kind: "percent" },
  page_views: { api: "screenPageViews", about: "Page views.", kind: "count" },
  views_per_visit: {
    api: "screenPageViewsPerSession",
    about: "Page views per visit.",
    kind: "ratio",
  },
  avg_time_seconds: {
    api: "userEngagementDuration",
    about:
      "Engagement time per visitor in seconds (as on the dashboard). Can't be sorted on or used as a minimum.",
    kind: "seconds",
    uses: ["userEngagementDuration", "activeUsers"],
  },
  events: { api: "eventCount", about: "How many times events happened.", kind: "count" },
  key_events: { api: "keyEvents", about: "How many key events happened.", kind: "count" },
  purchases: { api: "ecommercePurchases", about: "Purchases (GA4 e-commerce).", kind: "count" },
  revenue: {
    api: "purchaseRevenue",
    about: "Purchase revenue in the property's currency.",
    kind: "money",
  },
} as const satisfies Record<string, Measure>;

export type Ga4Breakdown = keyof typeof GA4_BREAKDOWNS;
export type Ga4Measure = keyof typeof GA4_MEASURES;
export const GA4_BREAKDOWN_NAMES = Object.keys(GA4_BREAKDOWNS) as [Ga4Breakdown, ...Ga4Breakdown[]];
export const GA4_MEASURE_NAMES = Object.keys(GA4_MEASURES) as [Ga4Measure, ...Ga4Measure[]];

export const MATCHES = [
  "is",
  "is_not",
  "contains",
  "not_contains",
  "starts_with",
  "one_of",
  "pattern",
] as const;
export type Match = (typeof MATCHES)[number];

export type FieldFilter<F extends string> = {
  field: F;
  match: Match;
  value?: string;
  values?: string[];
};

export type AnalyticsQuestion = {
  breakdowns: Ga4Breakdown[];
  measures: Ga4Measure[];
  filters?: FieldFilter<Ga4Breakdown>[];
  minimum?: { measure: Ga4Measure; atLeast: number };
  sort?: { by: Ga4Breakdown | Ga4Measure; direction?: "asc" | "desc" };
  limit?: number;
  compare?: boolean;
};

export const EXPLORE_LIMITS = {
  breakdowns: 3,
  measures: 6,
  filters: 5,
  rows: 250,
  searchRows: 1000,
} as const;

const DEFAULT_ROWS = 50;
const isMeasure = (name: string): name is Ga4Measure => name in GA4_MEASURES;

/** A reason the question can't be asked, in plain words, or null. */
export function checkAnalytics(q: AnalyticsQuestion): string | null {
  if (q.measures.length === 0) return "Ask for at least one measure (list_fields has them).";
  if (q.breakdowns.length > EXPLORE_LIMITS.breakdowns)
    return `At most ${EXPLORE_LIMITS.breakdowns} breakdowns at once.`;
  if (q.measures.length > EXPLORE_LIMITS.measures)
    return `At most ${EXPLORE_LIMITS.measures} measures at once.`;
  if ((q.filters?.length ?? 0) > EXPLORE_LIMITS.filters)
    return `At most ${EXPLORE_LIMITS.filters} filters at once.`;
  for (const f of q.filters ?? []) {
    const problem = checkFilter(f);
    if (problem) return problem;
  }
  if (q.minimum && GA4_MEASURES[q.minimum.measure].kind === "seconds")
    return "avg_time_seconds can't be used as a minimum: use visitors or sessions.";
  if (q.sort) {
    if (isMeasure(q.sort.by)) {
      if (!q.measures.includes(q.sort.by))
        return `Sort by a measure you asked for (${q.sort.by} isn't one).`;
      if (GA4_MEASURES[q.sort.by].kind === "seconds")
        return "avg_time_seconds can't be sorted on: sort by visitors and compare the times.";
    } else if (!q.breakdowns.includes(q.sort.by)) {
      return `Sort by a breakdown you asked for (${q.sort.by} isn't one).`;
    }
  }
  return null;
}

function checkFilter(f: FieldFilter<string>): string | null {
  if (f.match === "one_of") {
    if (!f.values?.length) return `The one_of filter on ${f.field} needs values.`;
    if (f.values.length > 50) return "A one_of filter takes at most 50 values.";
  } else if (!f.value) {
    return `The ${f.match} filter on ${f.field} needs a value.`;
  }
  if (f.match === "pattern") {
    try {
      new RegExp(f.value!);
    } catch {
      return `"${f.value}" isn't a valid pattern.`;
    }
  }
  return null;
}

function ga4Filter(f: FieldFilter<Ga4Breakdown>): FilterExpression {
  const fieldName = GA4_BREAKDOWNS[f.field].api;
  const string = (matchType: string, value: string): FilterExpression => ({
    filter: {
      fieldName,
      stringFilter: { matchType: matchType as never, value, caseSensitive: false },
    },
  });
  switch (f.match) {
    case "is":
      return string("EXACT", f.value!);
    case "is_not":
      return { notExpression: string("EXACT", f.value!) };
    case "contains":
      return string("CONTAINS", f.value!);
    case "not_contains":
      return { notExpression: string("CONTAINS", f.value!) };
    case "starts_with":
      return string("BEGINS_WITH", f.value!);
    case "pattern":
      return string("PARTIAL_REGEXP", f.value!);
    case "one_of":
      return { filter: { fieldName, inListFilter: { values: f.values!, caseSensitive: false } } };
  }
}

/** The GA4 metrics to ask for: each measure's own, plus what computed ones need. */
function apiMetrics(measures: Ga4Measure[]): string[] {
  const out: string[] = [];
  for (const m of measures) {
    const def: Measure = GA4_MEASURES[m];
    for (const api of def.uses ?? [def.api]) if (!out.includes(api)) out.push(api);
  }
  return out;
}

/** The GA4 runReport request for a question (dates as YYYY-MM-DD). */
export function analyticsRequest(
  q: AnalyticsQuestion,
  current: { start: string; end: string },
  previous: { start: string; end: string } | null,
): RunReportRequest {
  const limit = Math.min(q.limit ?? DEFAULT_ROWS, EXPLORE_LIMITS.rows);
  const filters = (q.filters ?? []).map(ga4Filter);
  const sortBy = q.sort?.by ?? defaultSort(q);
  const desc = (q.sort?.direction ?? (isMeasure(sortBy) ? "desc" : "asc")) === "desc";
  return {
    dateRanges: [
      { startDate: current.start, endDate: current.end, name: "current" },
      ...(previous ? [{ startDate: previous.start, endDate: previous.end, name: "previous" }] : []),
    ],
    dimensions: q.breakdowns.map((b) => ({ name: GA4_BREAKDOWNS[b].api })),
    metrics: apiMetrics(q.measures).map((name) => ({ name })),
    ...(filters.length === 1
      ? { dimensionFilter: filters[0] }
      : filters.length > 1
        ? { dimensionFilter: { andGroup: { expressions: filters } } }
        : {}),
    ...(q.minimum
      ? {
          metricFilter: {
            filter: {
              fieldName: GA4_MEASURES[q.minimum.measure].api,
              numericFilter: {
                operation: "GREATER_THAN_OR_EQUAL",
                value: { doubleValue: q.minimum.atLeast },
              },
            },
          },
        }
      : {}),
    orderBys: [
      isMeasure(sortBy)
        ? { metric: { metricName: GA4_MEASURES[sortBy].api }, desc }
        : { dimension: { dimensionName: GA4_BREAKDOWNS[sortBy].api }, desc },
    ],
    // With the period before, both periods share the rows: ask for more so most rows of
    // the current period find their match.
    limit: previous ? Math.min(limit * 3, 1000) : limit,
    metricAggregations: ["TOTAL" as never],
    keepEmptyRows: false,
  };
}

/** Time breakdowns read best in order; anything else busiest first. */
function defaultSort(q: AnalyticsQuestion): Ga4Breakdown | Ga4Measure {
  const time = q.breakdowns.find((b) => "time" in GA4_BREAKDOWNS[b]);
  if (time && q.breakdowns.length === 1) return time;
  const sortable = q.measures.find((m) => GA4_MEASURES[m].kind !== "seconds");
  return sortable ?? q.breakdowns[0] ?? q.measures[0]!;
}

/** GA4's value of a breakdown in plain form: dates as YYYY-MM-DD, weeks as 2026-W48. */
export function breakdownValue(b: Ga4Breakdown, raw: string): string {
  if (b === "day" && /^\d{8}$/.test(raw))
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6)}`;
  if (b === "month" && /^\d{6}$/.test(raw)) return `${raw.slice(0, 4)}-${raw.slice(4)}`;
  if (b === "week" && /^\d{6}$/.test(raw)) return `${raw.slice(0, 4)}-W${raw.slice(4)}`;
  return raw;
}

const round = (n: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/** A measure's value from GA4's metrics, rounded for reading (rates in %). */
function measureValue(m: Ga4Measure, metrics: Record<string, number>): number | null {
  const def: Measure = GA4_MEASURES[m];
  if (def.kind === "seconds") {
    const people = metrics.activeUsers ?? 0;
    return people > 0 ? Math.round((metrics.userEngagementDuration ?? 0) / people) : null;
  }
  const v = metrics[def.api];
  if (v === undefined) return null;
  if (def.kind === "percent") return round(v * 100, 1);
  if (def.kind === "money" || def.kind === "ratio") return round(v, 2);
  return v;
}

export type ExploreRow = Record<string, string | number | null | Record<string, number | null>>;

export type ExploreAnswer = {
  rows: ExploreRow[];
  /** Every row of the current period came back (none cut off by the limit). */
  complete: boolean;
  /** How many rows GA4 or Search Console had in all. */
  rowsInAll: number;
  totals: Record<string, number | null> | null;
  notes: string[];
};

/** The change for a measure: % for counts, points for rates. */
function changeOf(kind: MeasureKind, now: number | null, before: number | null) {
  if (now === null || before === null) return null;
  if (kind === "percent") return round(now - before, 1);
  return change(now, before);
}

/** GA4's answer as plain rows, with the period before matched by breakdowns when asked. */
export function analyticsAnswer(
  q: AnalyticsQuestion,
  response: RunReportResponse,
  compared: boolean,
): ExploreAnswer {
  const limit = Math.min(q.limit ?? DEFAULT_ROWS, EXPLORE_LIMITS.rows);
  const rows = readRows(response);
  const keyOf = (dims: Record<string, string>) =>
    q.breakdowns.map((b) => dims[GA4_BREAKDOWNS[b].api] ?? "").join("\u0000");
  const before = new Map<string, Record<string, number>>();
  for (const r of rows) if (r.period === "previous") before.set(keyOf(r.dims), r.metrics);
  const currentRows = rows.filter((r) => r.period === "current");
  const rowsInAll = Number(response.rowCount ?? currentRows.length);
  // With the period before, GA4's row count covers both periods.
  const complete = compared ? rows.length >= rowsInAll : currentRows.length >= rowsInAll;

  const out = currentRows.slice(0, limit).map((r) => {
    const row: ExploreRow = {};
    for (const b of q.breakdowns) row[b] = breakdownValue(b, r.dims[GA4_BREAKDOWNS[b].api] ?? "");
    const prev = before.get(keyOf(r.dims));
    for (const m of q.measures) {
      const now = measureValue(m, r.metrics);
      if (!compared) {
        row[m] = now;
        continue;
      }
      // Not among the rows: none the period before when GA4 sent every row, unknown otherwise.
      const then = prev
        ? measureValue(m, prev)
        : complete && GA4_MEASURES[m].kind === "count"
          ? 0
          : null;
      row[m] = { now, before: then, change: changeOf(GA4_MEASURES[m].kind, now, then) };
    }
    return row;
  });

  const totalsRow = response.totals?.find(
    (t) => (t.dimensionValues ?? []).some((d) => d.value === "current") || !compared,
  );
  let totals: Record<string, number | null> | null = null;
  if (totalsRow) {
    const metricNames = (response.metricHeaders ?? []).map((h) => h.name ?? "");
    const metrics: Record<string, number> = {};
    metricNames.forEach(
      (name, i) => (metrics[name] = Number(totalsRow.metricValues?.[i]?.value ?? 0)),
    );
    totals = {};
    for (const m of q.measures) totals[m] = measureValue(m, metrics);
  }

  const notes: string[] = [];
  const meta = response.metadata;
  if (!complete) notes.push(`Google had ${rowsInAll} rows; these are the first ${out.length}.`);
  if (meta?.dataLossFromOtherRow)
    notes.push(
      'Google grouped some rows into "(other)" because the site has many distinct values.',
    );
  if (meta?.subjectToThresholding)
    notes.push(
      "Google hides small numbers in some rows for privacy (thresholding), so totals can be higher than the rows add up to.",
    );
  if ((meta?.samplingMetadatas?.length ?? 0) > 0)
    notes.push("Google sampled this report: the numbers are estimates from part of the data.");
  if (meta?.currencyCode && q.measures.includes("revenue"))
    notes.push(`Revenue is in ${meta.currencyCode}.`);
  return { rows: out, complete, rowsInAll, totals, notes };
}

// ── Search Console ───────────────────────────────────────────────────────

export const SEARCH_BREAKDOWNS = {
  search: { api: "query", about: "What people searched for on Google." },
  page: { api: "page", about: "The page Google showed (full address)." },
  country: {
    api: "country",
    about: "The searcher's country, as a three-letter code (deu, usa, gbr…).",
  },
  device: { api: "device", about: "DESKTOP, MOBILE or TABLET." },
  day: { api: "date", about: "The day, in California time (Search Console's own)." },
  result_type: {
    api: "searchAppearance",
    about: "How the result appeared (rich results, videos…). Best asked on its own.",
  },
} as const;

export type SearchBreakdown = keyof typeof SEARCH_BREAKDOWNS;
export const SEARCH_BREAKDOWN_NAMES = Object.keys(SEARCH_BREAKDOWNS) as [
  SearchBreakdown,
  ...SearchBreakdown[],
];
export const SEARCH_MEASURES = {
  clicks: "Clicks from Google search.",
  seen: "Times the site was shown in results (impressions).",
  click_rate: "Clicks ÷ seen, in %.",
  position: "Average position in results (1 is the top).",
} as const;
export type SearchMeasure = keyof typeof SEARCH_MEASURES;
export const SEARCH_MATCHES = [
  "is",
  "is_not",
  "contains",
  "not_contains",
  "pattern",
  "not_pattern",
] as const;
export type SearchMatch = (typeof SEARCH_MATCHES)[number];
export const SEARCH_TYPES = ["web", "image", "video", "news"] as const;

export type SearchQuestion = {
  breakdowns: SearchBreakdown[];
  filters?: { field: Exclude<SearchBreakdown, "day">; match: SearchMatch; value: string }[];
  sort?: { by: SearchMeasure; direction?: "asc" | "desc" };
  limit?: number;
  compare?: boolean;
  type?: (typeof SEARCH_TYPES)[number];
};

/** Rows asked of Google: enough that a sort other than clicks (Google's own order) is right. */
export const SEARCH_FETCH_ROWS = 5000;

export function checkSearch(q: SearchQuestion): string | null {
  if (q.breakdowns.length > EXPLORE_LIMITS.breakdowns)
    return `At most ${EXPLORE_LIMITS.breakdowns} breakdowns at once.`;
  if ((q.filters?.length ?? 0) > EXPLORE_LIMITS.filters)
    return `At most ${EXPLORE_LIMITS.filters} filters at once.`;
  for (const f of q.filters ?? []) {
    if (!f.value) return `The ${f.match} filter on ${f.field} needs a value.`;
    if (f.match === "pattern" || f.match === "not_pattern") {
      try {
        new RegExp(f.value);
      } catch {
        return `"${f.value}" isn't a valid pattern.`;
      }
    }
  }
  return null;
}

const SEARCH_OPERATOR: Record<SearchMatch, string> = {
  is: "equals",
  is_not: "notEquals",
  contains: "contains",
  not_contains: "notContains",
  pattern: "includingRegex",
  not_pattern: "excludingRegex",
};

export type ExploreSearchRequest = {
  startDate: string;
  endDate: string;
  dimensions: string[];
  dimensionFilterGroups?: {
    groupType: "and";
    filters: { dimension: string; operator: string; expression: string }[];
  }[];
  rowLimit: number;
  type: string;
  dataState: "final";
  aggregationType: "auto";
};

/** The searchAnalytics.query request for one period. `pageFilter` keeps a subdomain's pages. */
export function searchRequest(
  q: SearchQuestion,
  days: { start: string; end: string },
  pageFilter: string | null,
): ExploreSearchRequest {
  const filters = [
    ...(pageFilter
      ? [{ dimension: "page", operator: "includingRegex", expression: pageFilter }]
      : []),
    ...(q.filters ?? []).map((f) => ({
      dimension: SEARCH_BREAKDOWNS[f.field].api,
      operator: SEARCH_OPERATOR[f.match],
      expression: f.value,
    })),
  ];
  return {
    startDate: days.start,
    endDate: days.end,
    dimensions: q.breakdowns.map((b) => SEARCH_BREAKDOWNS[b].api),
    ...(filters.length ? { dimensionFilterGroups: [{ groupType: "and" as const, filters }] } : {}),
    rowLimit: SEARCH_FETCH_ROWS,
    type: q.type ?? "web",
    dataState: "final",
    aggregationType: "auto",
  };
}

type SearchCells = {
  clicks: number;
  seen: number;
  click_rate: number | null;
  position: number | null;
};

function cells(r: NonNullable<ScResponse["rows"]>[number]): SearchCells {
  const clicks = r.clicks ?? 0;
  const seen = r.impressions ?? 0;
  return {
    clicks,
    seen,
    click_rate: seen > 0 ? round((clicks / seen) * 100, 1) : null,
    position: r.position === undefined ? null : round(r.position, 1),
  };
}

/** Search Console's answer as plain rows, sorted and cut, with the period before when asked. */
export function searchAnswer(
  q: SearchQuestion,
  current: ScResponse,
  previous: ScResponse | null,
): ExploreAnswer {
  const limit = Math.min(q.limit ?? DEFAULT_ROWS, EXPLORE_LIMITS.searchRows);
  const keyOf = (keys: string[] | undefined) => (keys ?? []).join("\u0000");
  const before = new Map<string, SearchCells>();
  for (const r of previous?.rows ?? []) before.set(keyOf(r.keys), cells(r));
  const all = (current.rows ?? []).map((r) => ({ keys: r.keys ?? [], cells: cells(r) }));
  const fullPrevious = (previous?.rows?.length ?? 0) < SEARCH_FETCH_ROWS;
  const by = q.sort?.by ?? "clicks";
  const dir = (q.sort?.direction ?? (by === "position" ? "asc" : "desc")) === "desc" ? -1 : 1;
  const value = (c: SearchCells) => c[by] ?? (dir === 1 ? Infinity : -Infinity);
  all.sort((a, b) => dir * (value(a.cells) - value(b.cells)) || b.cells.seen - a.cells.seen);

  const rows = all.slice(0, limit).map(({ keys, cells: now }) => {
    const row: ExploreRow = {};
    q.breakdowns.forEach((b, i) => (row[b] = keys[i] ?? ""));
    if (!previous) return { ...row, ...now };
    const then =
      before.get(keyOf(keys)) ??
      (fullPrevious ? { clicks: 0, seen: 0, click_rate: null, position: null } : null);
    return {
      ...row,
      clicks: {
        now: now.clicks,
        before: then?.clicks ?? null,
        change: then ? change(now.clicks, then.clicks) : null,
      },
      seen: {
        now: now.seen,
        before: then?.seen ?? null,
        change: then ? change(now.seen, then.seen) : null,
      },
      click_rate: { now: now.click_rate, before: then?.click_rate ?? null },
      position: { now: now.position, before: then?.position ?? null },
    };
  });

  const complete = all.length < SEARCH_FETCH_ROWS && all.length <= limit;
  const notes: string[] = [];
  if (all.length >= SEARCH_FETCH_ROWS)
    notes.push(
      `Google sent its first ${SEARCH_FETCH_ROWS} rows, by clicks; rarer rows aren't included.`,
    );
  else if (all.length > limit)
    notes.push(`${all.length} rows in all; these are the first ${limit}.`);
  if (q.breakdowns.includes("search") || q.filters?.some((f) => f.field === "search"))
    notes.push(
      "Google leaves out very rare searches for privacy, so searches add up to less than the site's total clicks.",
    );
  return { rows, complete, rowsInAll: all.length, totals: null, notes };
}

/** The whole menu, for list_fields. */
export function fieldMenu() {
  const list = <T extends Record<string, { api: string; about: string }>>(o: T) =>
    Object.entries(o).map(([name, d]) => ({ name, google: d.api, about: d.about }));
  return {
    analytics: {
      breakdowns: list(GA4_BREAKDOWNS),
      measures: list(GA4_MEASURES),
      filters: MATCHES,
      limits: {
        breakdowns: EXPLORE_LIMITS.breakdowns,
        measures: EXPLORE_LIMITS.measures,
        rows: EXPLORE_LIMITS.rows,
      },
    },
    search: {
      breakdowns: list(SEARCH_BREAKDOWNS),
      measures: Object.entries(SEARCH_MEASURES).map(([name, about]) => ({ name, about })),
      filters: SEARCH_MATCHES,
      types: SEARCH_TYPES,
      limits: {
        breakdowns: EXPLORE_LIMITS.breakdowns,
        rows: EXPLORE_LIMITS.searchRows,
        months: 16,
      },
    },
  };
}
