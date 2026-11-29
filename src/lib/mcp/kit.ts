import "server-only";
import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { mcpDay, type Site } from "@/lib/db/schema";
import {
  comparisonGap,
  customDays,
  rangeLabel,
  type RangeType,
  type RangeWindow,
} from "@/lib/ga4/ranges";
import { reportError } from "@/lib/report-error";
import { inspectUrl, type IndexStatus } from "@/lib/search-console/client";
import { siteList } from "@/lib/sites/access";
import { siteName } from "@/lib/sites/label";
import { getUserSites } from "@/lib/sites/sites";
import { takeCall, takeFresh, takeInspection } from "./limits";
import { change, resolveRange, resolveSite, toolText, RANGE_NAMES } from "./shape";

/** What every MCP tool shares (docs/SPEC.md section 32): inputs, the checks, answers. */

export type McpUser = { id: string };

export type ToolResult = {
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

export const ok = (summary: string, data: Record<string, unknown>): ToolResult => ({
  content: [{ type: "text", text: toolText(summary, data) }],
  structuredContent: data,
});
export const fail = (message: string): ToolResult => ({
  content: [{ type: "text", text: message }],
  isError: true,
});

export const ENDED =
  "This SimpleDash account's free trial has ended, so its numbers are paused. Subscribe at https://simpledash.app/settings/billing to see them again; nothing was deleted.";

// ── Tool settings ───────────────────────────────────────────────────────

/**
 * A read-only tool's title and annotations (docs/mcp.md, "Tools"). The title goes in both
 * places: assistants show the top-level one, and directories (Claude's among them) read
 * `annotations.title`. `openWorld` marks the tools that ask Google about live pages.
 */
export function readOnlyTool(title: string, { openWorld = false }: { openWorld?: boolean } = {}) {
  return {
    title,
    annotations: { title, readOnlyHint: true, destructiveHint: false, openWorldHint: openWorld },
  };
}

// ── Inputs ──────────────────────────────────────────────────────────────

export const site = z
  .string()
  .max(200)
  .optional()
  .describe(
    "Which site: its id or address in this SimpleDash account. Leave it out for the site the dashboard opens with.",
  );
/** The same, where "all" asks every site at once. */
export const siteOrAll = z
  .string()
  .max(200)
  .optional()
  .describe(
    'Which site: its id or address in this SimpleDash account, or "all" for every site at once. Leave it out for the site the dashboard opens with.',
  );
export const range = z
  .enum(RANGE_NAMES)
  .optional()
  .describe(
    "The period: today, yesterday, 7d (last 7 days, the default), 30d or 12m. Periods end today, so far, except yesterday.",
  );
export const start = z
  .string()
  .optional()
  .describe("Instead of range: the first day, YYYY-MM-DD, in the site's time zone.");
export const end = z
  .string()
  .optional()
  .describe("Instead of range: the last day, YYYY-MM-DD. Days after today are cut off.");
export const limit = z
  .number()
  .int()
  .min(1)
  .max(100)
  .optional()
  .describe("How many rows, busiest first (default 20).");
export const periodInput = { site, range, start, end };

export type PeriodInput = { site?: string; range?: string; start?: string; end?: string };

// ── Shared steps ────────────────────────────────────────────────────────

/** Counts one tool call for /admin: a number per user per day, nothing else. */
export function countCall(userId: string) {
  after(async () => {
    const day = new Date().toISOString().slice(0, 10);
    await db
      .insert(mcpDay)
      .values({ userId, day, calls: 1 })
      .onConflictDoUpdate({
        target: [mcpDay.userId, mcpDay.day],
        set: { calls: sql`${mcpDay.calls} + 1` },
      })
      .catch((error) => reportError("MCP usage count failed", error));
  });
}

export type Ready = { site: Site; range: RangeType };

/** The checks every tool runs: access, the hourly budget, the site and the days. */
export async function prepare(
  user: McpUser,
  ended: boolean,
  input: PeriodInput,
): Promise<Ready | { error: string }> {
  if (ended) return { error: ENDED };
  const call = takeCall(user.id);
  if (!call.ok) {
    return {
      error: `That's a lot of questions in one hour. Try again in ${call.retryMinutes} minutes.`,
    };
  }
  countCall(user.id);
  const sites = siteList(await getUserSites(user.id));
  const found = resolveSite(sites, input.site);
  if ("error" in found) return found;
  if (found.site.status === "needs_reconnect") {
    return {
      error:
        "SimpleDash's Google access for this account ended. Sign in again at https://simpledash.app/signin to see the numbers.",
    };
  }
  if (found.site.status === "no_access") {
    return {
      error: `This Google account can't read ${siteName(found.site)} in Google Analytics any more.`,
    };
  }
  const resolved = resolveRange(input, found.site.timeZone);
  if ("error" in resolved) return resolved;
  if (customDays(resolved.range)) {
    const allowed = takeFresh(user.id);
    if (!allowed.ok) {
      return {
        error: `Too many custom date ranges this hour. Use a preset range, or try again in ${allowed.retryMinutes} minutes.`,
      };
    }
  }
  return { site: found.site, range: resolved.range };
}

export const siteInfo = (s: Site) => ({ id: s.id, name: siteName(s), domain: s.domain });

export function period(w: RangeWindow, r: RangeType, s: Site) {
  return {
    label: rangeLabel(r),
    start: w.current.start,
    end: w.current.end,
    comparedWith: { start: w.previous.start, end: w.previous.end },
    timeZone: w.timeZone,
    // Today isn't over, and Google adds visits a few hours late.
    stillUpdating: w.endsToday || w.includesYesterday,
    noComparison: comparisonGap(w, s.propertyCreatedAt),
  };
}

/** When the numbers couldn't be refreshed: what to tell the assistant. */
export function problemNote(problem: string | null): string | null {
  if (!problem) return null;
  if (problem === "quota")
    return "Google's hourly limit for this site was reached: these numbers are from the last refresh.";
  if (problem === "revoked") return "Google access ended: these numbers are from before.";
  return "Google Analytics didn't answer just now: these numbers are from the last refresh.";
}

export const numberLine = (now: number | null, before: number | null, comparable: boolean) =>
  now === null
    ? null
    : {
        value: now,
        before,
        changePercent: comparable && before !== null ? change(now, before) : null,
      };

const DAY = 24 * 60 * 60 * 1000;
/** Google's answer for a page, kept a day per site and address. */
const inspections = new Map<
  string,
  { result: { status: IndexStatus; link: string | null }; until: number }
>();

export type Inspection = { status: IndexStatus; link: string | null };

/** One page checked in Google's index: cached a day, else one of the day's page checks. */
export async function inspectPage(
  user: McpUser,
  s: Site,
  pageUrl: string,
): Promise<{ result: Inspection } | { error: string }> {
  const key = `${s.id} ${pageUrl}`;
  const cached = inspections.get(key);
  if (cached && cached.until > Date.now()) return { result: cached.result };
  const allowed = takeInspection(user.id);
  if (!allowed.ok)
    return { error: `That's the day's page checks. Try again in ${allowed.retryMinutes} minutes.` };
  try {
    const result = await inspectUrl(s.userId, s.searchConsoleUrl!, pageUrl);
    inspections.set(key, { result, until: Date.now() + DAY });
    if (inspections.size > 5000) inspections.clear();
    return { result };
  } catch {
    return { error: "Search Console didn't answer the page check. Try again in a minute." };
  }
}

/** A page check in plain fields. */
export function inspectionFields(pageUrl: string, r: Inspection) {
  const st = r.status;
  return {
    page: pageUrl,
    inGoogle: st.verdict === "PASS",
    verdict: st.verdict ?? null,
    status: st.coverageState ?? null,
    lastCrawl: st.lastCrawlTime ?? null,
    pageFetch: st.pageFetchState ?? null,
    robotsTxt: st.robotsTxtState ?? null,
    indexing: st.indexingState ?? null,
    googleCanonical: st.googleCanonical ?? null,
    yourCanonical: st.userCanonical ?? null,
    crawledAs: st.crawledAs ?? null,
    searchConsoleLink: r.link,
  };
}

/** A page of the site as a full address, from a path or address; null when it's another site's. */
export function sitePageUrl(s: Site, input: string): string | null {
  const base = s.domain
    ? `https://${s.domain}`
    : s.searchConsoleUrl?.startsWith("sc-domain:")
      ? `https://${s.searchConsoleUrl.slice("sc-domain:".length)}`
      : (s.searchConsoleUrl ?? undefined);
  let url: URL;
  try {
    url = new URL(input, base);
  } catch {
    return null;
  }
  const host = url.host.replace(/^www\./, "");
  const own = (s.domain ?? new URL(base ?? "https://x").host).replace(/^www\./, "");
  if (own && !host.endsWith(own)) return null;
  return url.toString();
}

/** The sites a question is about: one, or every site with `site: "all"` (up to 25). */
export async function sitesFor(
  user: McpUser,
  wanted: string | undefined,
): Promise<Site[] | { error: string }> {
  const sites = siteList(await getUserSites(user.id));
  if (wanted?.trim().toLowerCase() === "all") {
    if (sites.length === 0)
      return { error: "This SimpleDash account has no Google Analytics site yet." };
    return sites.slice(0, 25);
  }
  const found = resolveSite(sites, wanted);
  return "error" in found ? found : [found.site];
}

export type EachSite = { site: Site; range: RangeType } | { site: Site; error: string };

/**
 * The checks for a question that may cover every site (`site: "all"`): access and the hourly
 * budget once, then each site's status and days. One site failing doesn't stop the others.
 */
export async function prepareEach(
  user: McpUser,
  ended: boolean,
  input: PeriodInput,
): Promise<EachSite[] | { error: string }> {
  if (ended) return { error: ENDED };
  const call = takeCall(user.id);
  if (!call.ok) {
    return {
      error: `That's a lot of questions in one hour. Try again in ${call.retryMinutes} minutes.`,
    };
  }
  countCall(user.id);
  const sites = await sitesFor(user, input.site);
  if ("error" in sites) return sites;
  let charged = false;
  const out: EachSite[] = [];
  for (const s of sites) {
    if (s.status === "needs_reconnect") {
      out.push({ site: s, error: "SimpleDash's Google access for this account ended." });
      continue;
    }
    if (s.status === "no_access") {
      out.push({ site: s, error: "This Google account can't read this site any more." });
      continue;
    }
    const resolved = resolveRange(input, s.timeZone);
    if ("error" in resolved) return resolved;
    if (customDays(resolved.range) && !charged) {
      charged = true;
      const allowed = takeFresh(user.id);
      if (!allowed.ok) {
        return {
          error: `Too many new date ranges this hour. Use a preset range, or try again in ${allowed.retryMinutes} minutes.`,
        };
      }
    }
    out.push({ site: s, range: resolved.range });
  }
  return out;
}
