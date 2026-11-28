import "server-only";
import { createHash } from "node:crypto";
import type { Site } from "@/lib/db/schema";
import { blockedProblem, handleError } from "@/lib/ga4/cache";
import { cacheDeps } from "@/lib/ga4/data";
import { classifyError, type Ga4Problem } from "@/lib/ga4/errors";
import { handle as handleSearchError } from "@/lib/search-console/data";
import type { SearchProblem } from "@/lib/search-console/client";
import { takeFresh } from "./limits";

/**
 * Runs the explore and SEO tools' Google questions (docs/SPEC.md section 32.1) through
 * SimpleDash's own cache: `report_cache`, keyed by a hash of the question, holding the
 * answer's totals only. A cached answer costs Google nothing; a fresh one uses the person's
 * hourly budget, and Google's errors have the same effects as on the dashboard.
 */

const RANGE = "mcp";
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

export type McpReport = "mcp_ga4" | "mcp_search" | "mcp_pages" | "mcp_seo" | "mcp_sitemaps";

type Key = { report: string; paramsHash: string };
type Row = Key & { windowStart: string; windowEnd: string; payload: unknown; fetchedAt: Date };
type Store = {
  read(propertyId: string, rangeType: string, keys: Key[]): Promise<Row[]>;
  upsert(propertyId: string, rangeType: string, rows: Row[]): Promise<void>;
};
const store = cacheDeps.store as unknown as Store;

/** How long an answer stays fresh: short while its days are still filling up. */
export const freshFor = (stillUpdating: boolean) => (stillUpdating ? 30 * MINUTE : 24 * HOUR);

export const ga4ProblemText = (problem: Ga4Problem, message = ""): string =>
  ({
    revoked:
      "SimpleDash's Google access for this account ended. Sign in again at https://simpledash.app/signin.",
    no_access: "This Google account can't read the site in Google Analytics any more.",
    quota: "Google's hourly limit for this site was reached. Try again after the hour turns.",
    unavailable: "Google Analytics didn't answer just now. Try again in a minute.",
    bad_request: `Google Analytics turned this question down: ${message || "it can't combine these fields"}. Try other breakdowns or measures.`,
  })[problem];

export const searchProblemText = (problem: SearchProblem, message = ""): string =>
  ({
    revoked:
      "SimpleDash's Google access for this account ended. Sign in again at https://simpledash.app/signin.",
    scope:
      "SimpleDash can't read Search Console for this account: connect it again in Settings → the site → Google Search Console.",
    no_access: "This Google account can't read the site's Search Console property any more.",
    quota: "Search Console's limit for this site was reached. Try again in a few minutes.",
    unavailable: "Search Console didn't answer just now. Try again in a minute.",
    bad_request: `Search Console turned this question down: ${message || "it can't combine these fields"}.`,
  })[problem];

export type Answer<T> = { ok: true; data: T; note: string | null } | { ok: false; error: string };

/**
 * One cached Google question. `blocked` is a reason not to call Google at all right now;
 * `fetch` asks Google and shapes the answer; `onError` records what an error means and
 * returns it in words. A stale answer is shown with a note rather than nothing.
 */
export async function cachedAnswer<T>(opts: {
  site: Site;
  userId: string;
  report: McpReport;
  params: unknown;
  days: { start: string; end: string };
  maxAgeMs: number;
  blocked: string | null;
  fetch: () => Promise<T>;
  onError: (error: unknown) => Promise<string>;
  now?: Date;
}): Promise<Answer<T>> {
  const now = opts.now ?? new Date();
  const key: Key = {
    report: opts.report,
    paramsHash: createHash("sha256").update(JSON.stringify(opts.params)).digest("hex").slice(0, 40),
  };
  const [row] = await store.read(opts.site.propertyId, RANGE, [key]);
  const cached = row ? (row.payload as T) : null;
  const stale = (why: string): Answer<T> =>
    cached !== null
      ? { ok: true, data: cached, note: `From ${row!.fetchedAt.toISOString()}: ${why}` }
      : { ok: false, error: why };

  if (cached !== null && now.getTime() - row!.fetchedAt.getTime() < opts.maxAgeMs) {
    return { ok: true, data: cached, note: null };
  }
  if (opts.blocked) return stale(opts.blocked);
  const budget = takeFresh(opts.userId, now.getTime());
  if (!budget.ok) {
    return stale(
      `That's a lot of new questions to Google in one hour. Try again in ${budget.retryMinutes} minutes, or ask about periods already looked at.`,
    );
  }
  try {
    const data = await opts.fetch();
    await store.upsert(opts.site.propertyId, RANGE, [
      {
        ...key,
        windowStart: opts.days.start,
        windowEnd: opts.days.end,
        payload: data,
        fetchedAt: now,
      },
    ]);
    return { ok: true, data, note: null };
  } catch (error) {
    return stale(await opts.onError(error));
  }
}

/** What stops GA4 being asked for this site right now, in words. */
export function ga4Blocked(site: Site, now: Date = new Date()): string | null {
  const problem = blockedProblem(site, now);
  return problem ? ga4ProblemText(problem) : null;
}

/** Records a GA4 error like the dashboard does, and says it in words. */
export async function ga4ErrorText(site: Site, error: unknown): Promise<string> {
  const { problem } = await handleError(cacheDeps, site, error, new Date());
  return ga4ProblemText(problem, classifyError(error).message);
}

/** What stops Search Console being asked for this site right now, in words. */
export function searchBlocked(site: Site): string | null {
  if (!site.searchConsoleUrl)
    return "Search Console isn't connected for this site. Connect it in SimpleDash: Settings → the site → Google Search Console.";
  if (site.status === "needs_reconnect") return searchProblemText("revoked");
  return null;
}

/** Records a Search Console error like the dashboard does, and says it in words. */
export async function searchErrorText(site: Site, error: unknown): Promise<string> {
  const problem = await handleSearchError(site, error);
  return searchProblemText(problem, error instanceof Error ? error.message : "");
}
