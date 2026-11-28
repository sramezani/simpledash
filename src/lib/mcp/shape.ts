import {
  customRange,
  daysIn,
  isIsoDay,
  MAX_CUSTOM_DAYS,
  parseRange,
  todayIn,
  type RangeType,
} from "@/lib/ga4/ranges";
import type { PageQueries } from "@/lib/search-console/insights";

/**
 * The MCP tools' inputs and outputs (docs/SPEC.md section 32), without Google or the
 * database: which site and which days a question is about, and plain lists. Pure, so it is
 * tested.
 */

type SiteLike = {
  id: string;
  displayName: string;
  domain: string | null;
  isActive: boolean;
};

const bareHost = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");

/**
 * The site a question is about: by ID, address or name, or, when none is given, the only
 * site or the one the dashboard opens with. Null with a reason when it can't be told.
 */
export function resolveSite<S extends SiteLike>(
  sites: S[],
  wanted: string | undefined,
): { site: S } | { error: string } {
  if (sites.length === 0) {
    return {
      error:
        "This SimpleDash account has no Google Analytics site yet. Open simpledash.app/dashboard once to pick one.",
    };
  }
  if (!wanted?.trim()) {
    return { site: sites.find((s) => s.isActive) ?? sites[0]! };
  }
  const w = wanted.trim();
  const host = bareHost(w);
  const found =
    sites.find((s) => s.id === w) ??
    sites.find((s) => s.domain && bareHost(s.domain) === host) ??
    sites.find((s) => s.displayName.trim().toLowerCase() === w.toLowerCase());
  if (found) return { site: found };
  return {
    error: `No site matches "${w}". Call list_sites for the sites and their IDs.`,
  };
}

export const RANGE_NAMES = ["today", "yesterday", "7d", "30d", "12m"] as const;

/**
 * The days a question is about: a preset, or `start`/`end` dates (YYYY-MM-DD, in the site's
 * time zone), up to today and at most about five years.
 */
export function resolveRange(
  input: { range?: string; start?: string; end?: string },
  timeZone: string,
  now: Date = new Date(),
): { range: RangeType } | { error: string } {
  if (input.start || input.end) {
    const start = input.start ?? input.end!;
    const end = input.end ?? input.start!;
    if (!isIsoDay(start) || !isIsoDay(end)) {
      return { error: "Dates are written YYYY-MM-DD, for example 2026-11-01." };
    }
    const today = todayIn(timeZone, now);
    const [first, last] = start <= end ? [start, end] : [end, start];
    if (first > today) {
      return { error: `${first} is in the future for this site (today is ${today}).` };
    }
    const range = customRange(first, last > today ? today : last);
    const [from, to] = range.split("..") as [string, string];
    if (daysIn({ start: from, end: to }) > MAX_CUSTOM_DAYS) {
      return { error: "That's more than five years: ask for a shorter period." };
    }
    return { range };
  }
  return { range: parseRange(input.range ?? "7d") };
}

/** Whole-number % change, or null when there was nothing before. */
export function change(now: number, before: number): number | null {
  if (before === 0) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return Object.is(pct, -0) ? 0 : pct;
}

/** The searches that brought the most clicks, added up over every page they showed. */
export function topSearches(pages: PageQueries[], limit = 20) {
  const byQuery = new Map<
    string,
    { query: string; clicks: number; impressions: number; clicksBefore: number; pages: string[] }
  >();
  for (const p of pages) {
    for (const q of p.queries) {
      const row = byQuery.get(q.query) ?? {
        query: q.query,
        clicks: 0,
        impressions: 0,
        clicksBefore: 0,
        pages: [],
      };
      row.clicks += q.clicks;
      row.impressions += q.impressions;
      row.clicksBefore += q.clicksThen;
      if (!row.pages.includes(p.path)) row.pages.push(p.path);
      byQuery.set(q.query, row);
    }
  }
  return [...byQuery.values()]
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .slice(0, limit);
}

/** A tool's answer: a short line in plain words, then the numbers as JSON. */
export function toolText(summary: string, data: unknown): string {
  return `${summary}\n\n${JSON.stringify(data)}`;
}
