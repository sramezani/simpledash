import { browserLabel, channelLabel, sourceLabel, systemLabel } from "@/lib/ga4/labels";
import {
  addDays,
  daysIn,
  endOfMonth,
  keyToDate,
  keyToHour,
  seriesKeys,
  type RangeWindow,
} from "@/lib/ga4/ranges";
import type { LiveData } from "@/lib/ga4/live";
import type { Payloads, ReportName } from "@/lib/ga4/reports";

/**
 * Sample data shaped like a small SaaS site (docs/SPEC.md section 12). Used by the
 * landing demo and the "No GA4 property" state, always labelled "Sample data".
 * Deterministic: the same day always gets the same numbers.
 */

export const SAMPLE_SIGNUP_EVENT = "sign_up";
export const SAMPLE_SALE_EVENT = "purchase";
export const SAMPLE_DOMAIN = "yoursite.com";

/** A stable pseudo-random number in [0, 1) for a string. */
function noise(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

const EPOCH = Date.UTC(2026, 0, 1);

/** Visitors on one day: a slow upward trend, quieter weekends, and some noise. */
function dailyVisitors(isoDate: string): number {
  const t = new Date(`${isoDate}T00:00:00Z`);
  const daysSince = (t.getTime() - EPOCH) / 86_400_000;
  const trend = 180 * 1.0012 ** daysSince; // gentle growth, about 50% a year
  const weekday = t.getUTCDay();
  const week = weekday === 0 || weekday === 6 ? 0.68 : 1.04;
  const launch = isoDate.endsWith("-14") ? 1.9 : 1; // a small spike each month
  return Math.max(12, Math.round(trend * week * launch * (0.85 + noise(isoDate) * 0.3)));
}

function periodDays(range: { start: string; end: string }): string[] {
  const out: string[] = [];
  for (let d = range.start; d <= range.end; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Unique visitors over a period are fewer than the sum of daily visitors. */
function uniqueVisitors(range: { start: string; end: string }): number {
  const sum = periodDays(range).reduce((acc, d) => acc + dailyVisitors(d), 0);
  const days = daysIn(range);
  const overlap = days <= 7 ? 0.86 : days <= 31 ? 0.78 : 0.7;
  return Math.round(sum * overlap);
}

/** How a day's visitors spread over its hours: quiet at night, busiest in the afternoon. */
const HOUR_WEIGHTS = [
  2, 1.5, 1.2, 1, 1, 1.3, 2, 3, 4.2, 5.2, 5.8, 6.2, 6.4, 6.6, 6.8, 6.6, 6.2, 5.6, 5, 4.6, 4.2, 3.6,
  3, 2.4,
];
const HOUR_TOTAL = HOUR_WEIGHTS.reduce((a, b) => a + b, 0);

/** Visitors in one hour of a day. */
function hourlyVisitors(isoDate: string, hour: number): number {
  const share = (HOUR_WEIGHTS[hour] ?? 0) / HOUR_TOTAL;
  return Math.round(dailyVisitors(isoDate) * share * (0.8 + noise(`${isoDate}h${hour}`) * 0.4));
}

/** The part of the day that has passed by the end of `lastHour`, for "Today" so far. */
function dayShare(lastHour: number): number {
  return HOUR_WEIGHTS.slice(0, lastHour + 1).reduce((a, b) => a + b, 0) / HOUR_TOTAL;
}

function split<T extends string>(total: number, shares: [T, number][]): [T, number][] {
  return shares.map(([name, share]) => [name, Math.round(total * share)]);
}

const SOURCES: [string, number][] = [
  ["google", 0.41],
  ["(direct)", 0.24],
  ["news.ycombinator.com", 0.09],
  ["t.co", 0.06],
  ["reddit.com", 0.05],
  ["chatgpt.com", 0.035],
  ["producthunt.com", 0.03],
  ["bing", 0.025],
  ["github.com", 0.02],
  ["perplexity.ai", 0.012],
  ["duckduckgo", 0.01],
  ["claude.ai", 0.008],
];

/** What one sample sale is worth. */
const SALE_PRICE = 19;

/** Signups and sales per visitor, by source: which sources the sample's goals come from. */
const GOALS: [string, number, number][] = [
  ["google", 0.03, 0.006],
  ["(direct)", 0.045, 0.011],
  ["news.ycombinator.com", 0.012, 0.001],
  ["t.co", 0.02, 0.003],
  ["reddit.com", 0.015, 0.002],
  ["chatgpt.com", 0.06, 0.014],
  ["producthunt.com", 0.05, 0.008],
];

/**
 * Where the people behind each source's signups and sales first came from. GA4 credits
 * a direct return visit to the earlier source, so the usual story is: found on a forum
 * or social site, came back later through a Google search.
 */
const FIRST_VISITS: Record<string, [string, number][]> = {
  google: [
    ["google", 0.45],
    ["reddit.com", 0.2],
    ["producthunt.com", 0.15],
    ["t.co", 0.1],
    ["news.ycombinator.com", 0.1],
  ],
  "chatgpt.com": [
    ["chatgpt.com", 0.7],
    ["reddit.com", 0.3],
  ],
};

/**
 * A landing page's share of a source's visits the period before: on Google, the GA4 post
 * had a smaller share then. The shares still add up to 1, so the source's total holds.
 */
function thenShare(source: string, path: string): number {
  const tilt = (p: string) =>
    source === "google" && p === "/blog/ga4-without-the-confusion"
      ? 0.4
      : 0.9 + noise(`${source}${p}`) * 0.2;
  const total = LANDING.reduce((a, [p, share]) => a + share * tilt(p), 0);
  const own = LANDING.find(([p]) => p === path)?.[1] ?? 0;
  const all = LANDING.reduce((a, [, share]) => a + share, 0);
  return (own * tilt(path) * all) / total;
}

/** A source's visitors the period before, as a share of now: Google grew, X fell. */
function thenFactor(source: string): number {
  if (source === "google") return 0.8;
  if (source === "t.co") return 1.4;
  return 0.85 + noise(source) * 0.3;
}

/** Splits a count into whole parts by weight that add up to it exactly. */
export function wholeShares(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  let used = 0;
  let before = 0;
  return weights.map((weight) => {
    before += weight;
    const upTo = Math.round((total * before) / sum);
    const part = upTo - used;
    used = upTo;
    return part;
  });
}

/** The sample's signups and sales per visitor, now and the period before. */
const GOAL_RATES = {
  now: { signups: 0.031, sales: 0.006 },
  then: { signups: 0.027, sales: 0.007 },
};

/**
 * Sample signups and sales by source, now and the period before. They add up to the
 * Signups and Sales numbers.
 */
function sampleGoals(visitors: number, period: "now" | "then") {
  const rates = GOAL_RATES[period];
  const weight = (source: string) =>
    (SOURCES.find(([s]) => s === source)?.[1] ?? 0) * (period === "then" ? thenFactor(source) : 1);
  const signups = wholeShares(
    Math.round(visitors * rates.signups),
    GOALS.map(([source, rate]) => weight(source) * rate),
  );
  const sales = wholeShares(
    Math.round(visitors * rates.sales),
    GOALS.map(([source, , rate]) => weight(source) * rate),
  );
  return GOALS.map(([source], i) => ({ source, signups: signups[i]!, sales: sales[i]! }));
}

/** Sample signups and sales by landing page, adding up to the same numbers. */
function sampleLandingGoals(visitors: number) {
  const weights = SEARCH_LANDING.map(([, share, rate]) => share * rate);
  const signups = wholeShares(Math.round(visitors * GOAL_RATES.now.signups), weights);
  const sales = wholeShares(Math.round(visitors * GOAL_RATES.now.sales), weights);
  return SEARCH_LANDING.map(([path], i) => ({ path, signups: signups[i]!, sales: sales[i]! }));
}

/** Sample signups and sales per first source → last source, consistent with goals_sources. */
function samplePaths(current: number) {
  return sampleGoals(current, "now").flatMap(({ source: last, signups, sales }) => {
    const firsts = FIRST_VISITS[last] ?? [[last, 1]];
    const weights = firsts.map(([, share]) => share);
    const signupParts = wholeShares(signups, weights);
    const saleParts = wholeShares(sales, weights);
    return firsts.map(([first], i) => ({
      first,
      last,
      signups: signupParts[i]!,
      sales: saleParts[i]!,
    }));
  });
}

/** Sample counts grouped by days from the first visit. */
function sampleDays(total: number) {
  const [sameDay, week, month, later] = wholeShares(total, [0.45, 0.3, 0.15, 0.1]) as [
    number,
    number,
    number,
    number,
  ];
  return { sameDay, week, month, later, unknown: 0 };
}

const CHANNELS: [string, number][] = [
  ["Organic Search", 0.45],
  ["Direct", 0.24],
  ["Referral", 0.17],
  ["Organic Social", 0.1],
  ["AI Assistant", 0.04],
];

const PAGES: [string, number, number][] = [
  ["/", 0.62, 1.3],
  ["/pricing", 0.21, 1.15],
  ["/blog/ga4-without-the-confusion", 0.16, 1.05],
  ["/docs/getting-started", 0.11, 1.6],
  ["/blog/indie-launch-checklist", 0.08, 1.05],
  ["/changelog", 0.05, 1.2],
  ["/about", 0.03, 1],
  ["/blog/seo-for-small-sites", 0.03, 1.1],
];

const LANDING: [string, number][] = [
  ["/", 0.48],
  ["/blog/ga4-without-the-confusion", 0.17],
  ["/pricing", 0.09],
  ["/blog/indie-launch-checklist", 0.08],
  ["/docs/getting-started", 0.06],
  ["/blog/seo-for-small-sites", 0.04],
];

/** Landing pages of visits from Google search: share of them, and signups per visitor. */
const SEARCH_LANDING: [string, number, number][] = [
  ["/blog/ga4-without-the-confusion", 0.34, 0.012],
  ["/", 0.22, 0.05],
  ["/pricing", 0.12, 0.09],
  ["/blog/seo-for-small-sites", 0.1, 0.008],
  ["/docs/getting-started", 0.08, 0.03],
  ["/blog/indie-launch-checklist", 0.07, 0.01],
  ["/changelog", 0.03, 0],
];

const BROWSERS: [string, number][] = [
  ["Chrome", 0.58],
  ["Safari", 0.19],
  ["Edge", 0.07],
  ["Firefox", 0.06],
  ["Safari (in-app)", 0.03],
  ["Samsung Internet", 0.02],
  ["Opera", 0.012],
  ["Android Webview", 0.008],
];

const SYSTEMS: [string, number][] = [
  ["Macintosh", 0.36],
  ["Windows", 0.27],
  ["iOS", 0.19],
  ["Android", 0.12],
  ["Linux", 0.04],
  ["Chrome OS", 0.01],
];

const CITIES: [string, string, number][] = [
  ["San Francisco", "US", 0.06],
  ["New York", "US", 0.05],
  ["London", "GB", 0.05],
  ["Berlin", "DE", 0.04],
  ["Bengaluru", "IN", 0.035],
  ["Amsterdam", "NL", 0.03],
  ["Paris", "FR", 0.028],
  ["Toronto", "CA", 0.022],
  ["Munich", "DE", 0.02],
  ["São Paulo", "BR", 0.018],
  ["Madrid", "ES", 0.015],
  ["Sydney", "AU", 0.012],
  ["Stockholm", "SE", 0.01],
];

const COUNTRIES: [string, string, number][] = [
  ["US", "United States", 0.34],
  ["DE", "Germany", 0.1],
  ["GB", "United Kingdom", 0.09],
  ["IN", "India", 0.08],
  ["NL", "Netherlands", 0.05],
  ["FR", "France", 0.05],
  ["CA", "Canada", 0.04],
  ["BR", "Brazil", 0.03],
  ["ES", "Spain", 0.025],
  ["AU", "Australia", 0.02],
  ["SE", "Sweden", 0.015],
  ["PL", "Poland", 0.012],
];

function samplePayload<R extends ReportName>(report: R, window: RangeWindow): Payloads[R] {
  const soFar =
    window.granularity === "dateHour" && window.endsToday ? dayShare(window.lastHour ?? 23) : 1;
  const current = Math.round(uniqueVisitors(window.current) * soFar);
  const previous = uniqueVisitors(window.previous);
  const payloads: { [K in ReportName]: () => Payloads[K] } = {
    totals: () => ({
      current: {
        visitors: current,
        pageViews: Math.round(current * 2.4),
        engagementSeconds: current * 74,
      },
      previous: {
        visitors: previous,
        pageViews: Math.round(previous * 2.3),
        engagementSeconds: previous * 71,
      },
    }),
    series: () => ({
      granularity: window.granularity,
      points: seriesKeys(window).map((key) => {
        if (window.granularity === "dateHour") {
          return { key, visitors: hourlyVisitors(keyToDate(key), keyToHour(key)) };
        }
        if (window.granularity === "date") return { key, visitors: dailyVisitors(keyToDate(key)) };
        const start = keyToDate(key);
        const monthEnd = endOfMonth(start);
        const end = monthEnd < window.current.end ? monthEnd : window.current.end;
        return { key, visitors: uniqueVisitors({ start, end }) };
      }),
    }),
    sources: () => ({
      rows: SOURCES.map(([source, share]) => ({
        source,
        label: sourceLabel(source),
        visitors: Math.round(current * share),
        previous: Math.round(previous * share * thenFactor(source)),
      })),
    }),
    channels: () => ({
      rows: split(current, CHANNELS).map(([channel, visitors]) => ({
        channel,
        label: channelLabel(channel),
        visitors,
      })),
    }),
    pages: () => ({
      rows: PAGES.map(([path, share, perVisitor]) => ({
        path,
        visitors: Math.round(current * share),
        views: Math.round(current * share * perVisitor * 1.4),
      })),
    }),
    landing: () => ({
      rows: split(current, LANDING).map(([path, visitors]) => ({ path, visitors })),
    }),
    countries: () => ({
      rows: COUNTRIES.map(([code, name, share]) => ({
        code,
        name,
        visitors: Math.round(current * share),
      })),
    }),
    devices: () => ({
      rows: [
        { device: "desktop" as const, label: "Desktop", visitors: Math.round(current * 0.67) },
        { device: "mobile" as const, label: "Mobile", visitors: Math.round(current * 0.31) },
        { device: "tablet" as const, label: "Tablet", visitors: Math.round(current * 0.02) },
      ],
    }),
    actions: () => {
      // Times per visitor, the share of visitors who did it, and last period's times.
      const rates: [string, number, number, number][] = [
        ["page_view", 2.4, 1, 2.3],
        ["session_start", 1.3, 1, 1.28],
        ["first_visit", 0.71, 0.71, 0.7],
        ["user_engagement", 1.9, 0.82, 1.85],
        ["scroll", 0.62, 0.38, 0.6],
        ["click", 0.08, 0.05, 0.075],
        ["form_start", 0.052, 0.045, 0.05],
        ["form_submit", 0.018, 0.016, 0.017],
        [SAMPLE_SIGNUP_EVENT, GOAL_RATES.now.signups, 0.029, GOAL_RATES.then.signups],
        [SAMPLE_SALE_EVENT, GOAL_RATES.now.sales, 0.006, GOAL_RATES.then.sales],
        ["file_download", 0.012, 0.009, 0.011],
        ["view_search_results", 0.02, 0.012, 0.022],
        ["trial_started", 0.009, 0.009, 0.0],
      ];
      const pick = (f: (r: (typeof rates)[number]) => number) =>
        Object.fromEntries(rates.map((r) => [r[0], f(r)]).filter(([, n]) => (n as number) > 0));
      return {
        current: pick((r) => Math.round(current * r[1])),
        previous: pick((r) => Math.round(previous * r[3])),
        people: pick((r) => Math.round(current * r[2])),
        keyEvents: [SAMPLE_SIGNUP_EVENT, SAMPLE_SALE_EVENT].sort(),
        complete: true,
      };
    },
    sale_page_total: () => ({ current: 0, previous: 0 }),
    event_days: () => ({
      points: seriesKeys(window).map((key, i) => ({ key, count: 2 + ((i * 7) % 5) })),
    }),
    event_pages: () => ({
      rows: [
        {
          path: "/pricing",
          count: Math.round(current * 0.02),
          people: Math.round(current * 0.015),
        },
        { path: "/", count: Math.round(current * 0.01), people: Math.round(current * 0.008) },
      ],
    }),
    event_sources: () => ({
      rows: [
        { source: "google", label: "Google", count: Math.round(current * 0.015) },
        { source: "(direct)", label: "Direct", count: Math.round(current * 0.01) },
      ],
    }),
    event_extra: () => ({ dimension: "linkDomain", rows: [{ value: "github.com", count: 12 }] }),
    ai_sources: () => ({
      rows: [
        { assistant: "ChatGPT", visitors: Math.round(current * 0.035) },
        { assistant: "Perplexity", visitors: Math.round(current * 0.012) },
        { assistant: "Claude", visitors: Math.round(current * 0.008) },
        { assistant: "Gemini", visitors: Math.round(current * 0.004) },
      ],
    }),
    ai_pages: () => ({
      rows: [
        { path: "/blog/ga4-without-the-confusion", visitors: Math.round(current * 0.022) },
        { path: "/", visitors: Math.round(current * 0.019) },
        { path: "/docs/getting-started", visitors: Math.round(current * 0.009) },
      ],
    }),
    browsers: () => ({
      rows: BROWSERS.map(([browser, share]) => ({
        browser,
        label: browserLabel(browser),
        visitors: Math.round(current * share),
      })),
    }),
    systems: () => ({
      rows: SYSTEMS.map(([os, share]) => ({
        os,
        label: systemLabel(os),
        visitors: Math.round(current * share),
      })),
    }),
    cities: () => ({
      rows: CITIES.map(([city, code, share]) => ({
        city,
        code,
        visitors: Math.round(current * share),
      })),
    }),
    // Visits from Google search (41% of visitors), by landing page.
    search_landing: () => ({
      rows: SEARCH_LANDING.map(([path, share]) => ({
        path,
        visitors: Math.round(current * 0.41 * share),
      })),
      complete: true,
    }),
    search_signups: () => ({
      rows: SEARCH_LANDING.map(([path, share, rate]) => ({
        path,
        signups: Math.round(current * 0.41 * share * rate),
      })).filter((r) => r.signups > 0),
      complete: true,
    }),
    goals_sources: () => ({
      rows: sampleGoals(current, "now").map(({ source, signups, sales }) => ({
        source,
        label: sourceLabel(source),
        events: { [SAMPLE_SIGNUP_EVENT]: signups, [SAMPLE_SALE_EVENT]: sales },
      })),
    }),
    goals_landing: () => ({
      rows: sampleLandingGoals(current).map(({ path, signups, sales }) => ({
        path,
        events: { [SAMPLE_SIGNUP_EVENT]: signups, [SAMPLE_SALE_EVENT]: sales },
      })),
    }),
    sale_page_sources: () => ({ rows: [] }),
    sale_page_landing: () => ({ rows: [] }),
    purchase_sources: () => {
      const rows = sampleGoals(current, "now")
        .map(({ source, sales }) => ({
          source,
          label: sourceLabel(source),
          revenue: sales * SALE_PRICE,
        }))
        .filter((r) => r.revenue > 0);
      return { rows, total: rows.reduce((a, r) => a + r.revenue, 0) };
    },
    first_goals: () => {
      const byFirst = new Map<string, { signups: number; sales: number }>();
      for (const p of samplePaths(current)) {
        const entry = byFirst.get(p.first) ?? { signups: 0, sales: 0 };
        entry.signups += p.signups;
        entry.sales += p.sales;
        byFirst.set(p.first, entry);
      }
      return {
        rows: [...byFirst].map(([source, n]) => ({
          source,
          label: sourceLabel(source),
          events: { [SAMPLE_SIGNUP_EVENT]: n.signups, [SAMPLE_SALE_EVENT]: n.sales },
        })),
      };
    },
    first_sale_page: () => ({ rows: [] }),
    first_purchase: () => {
      const byFirst = new Map<string, number>();
      for (const p of samplePaths(current))
        byFirst.set(p.first, (byFirst.get(p.first) ?? 0) + p.sales * SALE_PRICE);
      const rows = [...byFirst]
        .filter(([, revenue]) => revenue > 0)
        .map(([source, revenue]) => ({ source, label: sourceLabel(source), revenue }))
        .sort((a, b) => b.revenue - a.revenue);
      return { rows, total: rows.reduce((a, r) => a + r.revenue, 0) };
    },
    goal_paths: () => ({
      rows: samplePaths(current).map((p) => ({
        first: p.first,
        firstLabel: sourceLabel(p.first),
        last: p.last,
        lastLabel: sourceLabel(p.last),
        events: { [SAMPLE_SIGNUP_EVENT]: p.signups, [SAMPLE_SALE_EVENT]: p.sales },
      })),
      complete: true,
    }),
    sale_page_paths: () => ({ rows: [], complete: true }),
    goal_days: () => {
      const paths = samplePaths(current);
      const total = (key: "signups" | "sales") => paths.reduce((a, p) => a + p[key], 0);
      return {
        events: {
          [SAMPLE_SIGNUP_EVENT]: sampleDays(total("signups")),
          [SAMPLE_SALE_EVENT]: sampleDays(total("sales")),
        },
        complete: true,
      };
    },
    sale_page_days: () => ({ days: sampleDays(0), complete: true }),
    // Sources by landing page, then and now: Google's visits to the GA4 post grew most.
    change_paths: () => ({
      rows: SOURCES.flatMap(([source, share]) => {
        const now = current * share;
        const then = previous * share * thenFactor(source);
        return LANDING.map(([path, landShare]) => ({
          source,
          path,
          now: Math.round(now * landShare),
          then: Math.round(then * thenShare(source, path)),
        }));
      }),
      complete: true,
    }),
    change_goals: () => ({
      rows: sampleGoals(current, "now").flatMap((now, i) => {
        const then = sampleGoals(previous, "then")[i]!;
        const nowWeights = LANDING.map(([, share]) => share);
        const thenWeights = LANDING.map(([path]) => thenShare(now.source, path));
        const signups = wholeShares(now.signups, nowWeights);
        const sales = wholeShares(now.sales, nowWeights);
        const thenSignups = wholeShares(then.signups, thenWeights);
        const thenSales = wholeShares(then.sales, thenWeights);
        return LANDING.map(([path], at) => ({
          source: now.source,
          path,
          now: { [SAMPLE_SIGNUP_EVENT]: signups[at]!, [SAMPLE_SALE_EVENT]: sales[at]! },
          then: { [SAMPLE_SIGNUP_EVENT]: thenSignups[at]!, [SAMPLE_SALE_EVENT]: thenSales[at]! },
        }));
      }),
      complete: true,
    }),
    change_sale_page: () => ({ rows: [], complete: true }),
    purchase_landing: () => {
      const rows = sampleLandingGoals(current)
        .map(({ path, sales }) => ({ path, revenue: sales * SALE_PRICE }))
        .filter((r) => r.revenue > 0);
      return { rows, total: rows.reduce((a, r) => a + r.revenue, 0) };
    },
  };
  return payloads[report]() as Payloads[R];
}

/** Sample reports for a window, in the same shape the cache returns. */
export function sampleReports<R extends ReportName>(
  window: RangeWindow,
  names: readonly R[],
): { [K in R]: { data: Payloads[K]; fetchedAt: null; fresh: true } } {
  return Object.fromEntries(
    names.map((name) => [
      name,
      { data: samplePayload(name, window), fetchedAt: null, fresh: true },
    ]),
  ) as { [K in R]: { data: Payloads[K]; fetchedAt: null; fresh: true } };
}

/** A calm moment on the sample site, for the landing demo and the dev preview. */
export const sampleLive: LiveData = {
  total: 9,
  minutes: 30,
  places: [
    { lat: 40.71, lng: -74.01, visitors: 2, label: "New York, United States", countryCode: "US" },
    { lat: 52.52, lng: 13.41, visitors: 2, label: "Berlin, Germany", countryCode: "DE" },
    { lat: 51.51, lng: -0.13, visitors: 1, label: "London, United Kingdom", countryCode: "GB" },
    { lat: 12.97, lng: 77.59, visitors: 1, label: "Bengaluru, India", countryCode: "IN" },
    { lat: 52.37, lng: 4.89, visitors: 1, label: "Amsterdam, Netherlands", countryCode: "NL" },
    {
      lat: 37.77,
      lng: -122.42,
      visitors: 1,
      label: "San Francisco, United States",
      countryCode: "US",
    },
    { lat: -33.87, lng: 151.21, visitors: 1, label: "Sydney, Australia", countryCode: "AU" },
  ],
  pages: [
    { title: "GA4 without the confusion · Blog", visitors: 3 },
    { title: "Pricing · Your site", visitors: 2 },
    { title: "Home · Your site", visitors: 2 },
    { title: "Getting started · Docs", visitors: 1 },
    { title: "Changelog · Your site", visitors: 1 },
  ],
  devices: [
    { device: "desktop", label: "Desktop", visitors: 6 },
    { device: "mobile", label: "Mobile", visitors: 3 },
  ],
  perMinute: [
    1, 0, 2, 1, 1, 0, 0, 1, 2, 3, 1, 0, 1, 2, 1, 1, 0, 2, 3, 2, 1, 1, 0, 1, 2, 4, 3, 2, 3, 2,
  ],
  events: { page_view: 41, click: 3, file_download: 1, [SAMPLE_SIGNUP_EVENT]: 2 },
};
