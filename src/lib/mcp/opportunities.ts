import { pageLabel, seenNotClicked, type PageRow } from "@/lib/search-console/insights";
import type { ScResponse } from "@/lib/search-console/reports";

/**
 * search_opportunities (docs/SPEC.md section 32.1): the SEO quick wins, from Search Console's
 * own rows and compared with the site's own numbers only. Counts and averages, never an
 * estimate of clicks to gain. Pure, so it is tested.
 */

export const OPPORTUNITY_SECTIONS = [
  "close_to_page_one",
  "low_click_rate",
  "competing_pages",
  "movers",
  "losing_pages",
] as const;
export type OpportunitySection = (typeof OPPORTUNITY_SECTIONS)[number];

/** Close to page one: average position from 4 to 20, with at least this many impressions. */
export const NEAR = { from: 4, to: 20, minSeen: 10 } as const;
/** A page counts for a search when it has this share of its impressions, and this many. */
export const COMPETING = { share: 0.1, minSeen: 20 } as const;
/** A move counts from this many clicks. */
export const MIN_MOVE = 3;
/** A page losing clicks starts from at least this many in the first block. */
export const LOSING_FROM = 20;
/** Days in each block for pages losing clicks. */
export const BLOCK_DAYS = 28;

export type QueryPage = {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  position: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const rate = (clicks: number, seen: number) => (seen > 0 ? round1((clicks / seen) * 100) : null);

/** Search Console rows by search and page. */
export function queryPageRows(response: ScResponse): QueryPage[] {
  return (response.rows ?? []).map((r) => ({
    query: r.keys?.[0] ?? "",
    page: r.keys?.[1] ?? "",
    clicks: r.clicks ?? 0,
    impressions: r.impressions ?? 0,
    position: r.position ?? 0,
  }));
}

/** Search Console rows by page. */
export function pageRows(response: ScResponse): PageRow[] {
  return (response.rows ?? []).map((r) => ({
    page: r.keys?.[0] ?? "",
    clicks: r.clicks ?? 0,
    impressions: r.impressions ?? 0,
    position: r.position ?? 0,
  }));
}

/** Searches at position 4 to 20 that are seen most: one step from page one or the top. */
export function closeToPageOne(rows: QueryPage[], domain: string | null, limit: number) {
  return rows
    .filter(
      (r) => r.position >= NEAR.from && r.position <= NEAR.to && r.impressions >= NEAR.minSeen,
    )
    .sort((a, b) => b.impressions - a.impressions || a.position - b.position)
    .slice(0, limit)
    .map((r) => ({
      search: r.query,
      page: pageLabel(r.page, domain),
      seen: r.impressions,
      clicks: r.clicks,
      clickRatePercent: rate(r.clicks, r.impressions),
      position: round1(r.position),
    }));
}

/** Pages clicked less than half as often as the site's own pages at about the same position. */
export function lowClickRate(pages: PageRow[], domain: string | null, limit: number) {
  const found = seenNotClicked(pages, domain, limit);
  return {
    pages: found.pages.map((p) => ({
      page: p.label,
      seen: p.impressions,
      clicks: p.clicks,
      clickRatePercent: round1(p.rate * 100),
      position: round1(p.position),
      positionGroup: p.group,
      siteClickRateAtThisPositionPercent: round1(p.siteRate * 100),
    })),
    siteClickRateByPosition: Object.fromEntries(
      Object.entries(found.groups).map(([g, r]) => [g, round1((r ?? 0) * 100)]),
    ),
  };
}

/** Searches where two or more of the site's pages each get a real share of the impressions. */
export function competingPages(rows: QueryPage[], domain: string | null, limit: number) {
  const byQuery = new Map<string, QueryPage[]>();
  for (const r of rows) byQuery.set(r.query, [...(byQuery.get(r.query) ?? []), r]);
  const out: {
    search: string;
    seen: number;
    clicks: number;
    pages: { page: string; seen: number; clicks: number; position: number }[];
  }[] = [];
  for (const [query, list] of byQuery) {
    const seen = list.reduce((a, r) => a + r.impressions, 0);
    const pages = list
      .filter((r) => r.impressions >= COMPETING.minSeen && r.impressions / seen >= COMPETING.share)
      .sort((a, b) => b.impressions - a.impressions);
    if (pages.length < 2) continue;
    out.push({
      search: query,
      seen,
      clicks: list.reduce((a, r) => a + r.clicks, 0),
      pages: pages.map((r) => ({
        page: pageLabel(r.page, domain),
        seen: r.impressions,
        clicks: r.clicks,
        position: round1(r.position),
      })),
    });
  }
  return out.sort((a, b) => b.seen - a.seen).slice(0, limit);
}

type Move = { now: number; before: number; delta: number };

function moves(now: Map<string, number>, before: Map<string, number>, limit: number) {
  const all: (Move & { key: string })[] = [];
  for (const key of new Set([...now.keys(), ...before.keys()])) {
    const n = now.get(key) ?? 0;
    const b = before.get(key) ?? 0;
    if (Math.abs(n - b) >= MIN_MOVE) all.push({ key, now: n, before: b, delta: n - b });
  }
  return {
    rising: all
      .filter((m) => m.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, limit),
    falling: all
      .filter((m) => m.delta < 0)
      .sort((a, b) => a.delta - b.delta)
      .slice(0, limit),
  };
}

const sum = <T>(rows: T[], key: (r: T) => string, value: (r: T) => number) => {
  const out = new Map<string, number>();
  for (const r of rows) out.set(key(r), (out.get(key(r)) ?? 0) + value(r));
  return out;
};

/** Searches and pages whose clicks moved most against the period before. */
export function movers(
  current: { queries: QueryPage[]; pages: PageRow[] },
  previous: { queries: QueryPage[]; pages: PageRow[] },
  domain: string | null,
  limit: number,
) {
  const q = moves(
    sum(
      current.queries,
      (r) => r.query,
      (r) => r.clicks,
    ),
    sum(
      previous.queries,
      (r) => r.query,
      (r) => r.clicks,
    ),
    limit,
  );
  const p = moves(
    sum(
      current.pages,
      (r) => r.page,
      (r) => r.clicks,
    ),
    sum(
      previous.pages,
      (r) => r.page,
      (r) => r.clicks,
    ),
    limit,
  );
  const search = (m: Move & { key: string }) => ({
    search: m.key,
    clicksNow: m.now,
    clicksBefore: m.before,
    change: m.delta,
  });
  const page = (m: Move & { key: string }) => ({
    page: pageLabel(m.key, domain),
    clicksNow: m.now,
    clicksBefore: m.before,
    change: m.delta,
  });
  return {
    searches: { rising: q.rising.map(search), falling: q.falling.map(search) },
    pages: { rising: p.rising.map(page), falling: p.falling.map(page) },
  };
}

/** The four 28-day blocks ending on Google's newest day, oldest first. */
export function losingBlocks(latestDay: string, addDays: (day: string, n: number) => string) {
  return [3, 2, 1, 0].map((i) => ({
    start: addDays(latestDay, -(i + 1) * BLOCK_DAYS + 1),
    end: addDays(latestDay, -i * BLOCK_DAYS),
  }));
}

/** Pages whose Google clicks fell in each of four 28-day blocks in a row. */
export function losingPages(
  blocks: { start: string; end: string; pages: PageRow[] }[],
  domain: string | null,
  limit: number,
) {
  const maps = blocks.map((b) =>
    sum(
      b.pages,
      (r) => r.page,
      (r) => r.clicks,
    ),
  );
  const first = maps[0] ?? new Map<string, number>();
  const out: {
    page: string;
    clicks: { from: string; to: string; clicks: number }[];
    lost: number;
  }[] = [];
  for (const [page, start] of first) {
    if (start < LOSING_FROM) continue;
    const series = maps.map((m) => m.get(page) ?? 0);
    if (!series.every((v, i) => i === 0 || v < series[i - 1]!)) continue;
    out.push({
      page: pageLabel(page, domain),
      clicks: blocks.map((b, i) => ({ from: b.start, to: b.end, clicks: series[i]! })),
      lost: series[0]! - series.at(-1)!,
    });
  }
  return out.sort((a, b) => b.lost - a.lost).slice(0, limit);
}
