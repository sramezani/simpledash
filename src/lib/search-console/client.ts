import "server-only";
import { withGoogleToken } from "@/lib/auth/google";
import { GoogleAccessError } from "@/lib/auth/google-errors";
import { classifyError } from "@/lib/ga4/errors";
import type { ScSite } from "./match";
import type { ScRequest, ScResponse } from "./reports";

/**
 * The only code that calls the Search Console API (docs/SPEC.md section 28.2), with
 * `fetch` and the user's own access token: no client library. A 401 is asked once more
 * with a new token (withGoogleToken).
 */

const BASE = "https://www.googleapis.com/webmasters/v3";
/** The URL Inspection API lives on its own host (docs/SPEC.md section 32). */
const INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";
const TIMEOUT_MS = 20_000;

export class SearchConsoleError extends Error {
  constructor(
    message: string,
    readonly httpStatusCode: number,
    readonly reason?: string,
  ) {
    super(message);
    this.name = "SearchConsoleError";
  }
}

/** Why Search Console couldn't be asked, in our words. */
export type SearchProblem =
  "revoked" | "scope" | "no_access" | "quota" | "unavailable" | "bad_request";

export function classifySearchError(error: unknown): SearchProblem {
  if (error instanceof GoogleAccessError) {
    return error.problem === "unavailable" ? "unavailable" : "revoked";
  }
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof SearchConsoleError && error.httpStatusCode === 403) {
    // The token doesn't carry the Search Console scope (it was unticked, or removed).
    if (
      /insufficient (authentication )?scopes|insufficientPermissions|SCOPE_INSUFFICIENT/i.test(
        `${message} ${error.reason ?? ""}`,
      )
    ) {
      return "scope";
    }
  }
  const problem = classifyError(error).problem;
  return problem;
}

function call<T>(userId: string, path: string, body?: unknown): Promise<T> {
  return withGoogleToken(userId, (token) => callWith<T>(token, path, body));
}

async function callWith<T>(token: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path.startsWith("https://") ? path : `${BASE}${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new SearchConsoleError("Search Console didn't answer", 503);
  }
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (
      json as {
        error?: { message?: string; status?: string; errors?: { reason?: string }[] };
      } | null
    )?.error;
    throw new SearchConsoleError(
      error?.message ?? `Search Console answered ${response.status}`,
      response.status,
      error?.errors?.[0]?.reason ?? error?.status,
    );
  }
  return json as T;
}

/** The Search Console properties the user's Google account can see. */
export async function listSearchConsoleSites(userId: string): Promise<ScSite[]> {
  const body = await call<{ siteEntry?: ScSite[] }>(userId, "/sites");
  return (body.siteEntry ?? []).filter((e) => typeof e.siteUrl === "string");
}

/** Any searchAnalytics.query body: the dashboard's reports, or an MCP explore question. */
export type SearchQueryBody =
  | ScRequest
  | {
      startDate: string;
      endDate: string;
      dimensions?: string[];
      dimensionFilterGroups?: {
        groupType: "and";
        filters: { dimension: string; operator: string; expression: string }[];
      }[];
      rowLimit?: number;
      type: string;
      dataState: "final" | "all";
      aggregationType: "auto";
    };

/** One Search Analytics query for a property. */
export function querySearchAnalytics(
  userId: string,
  siteUrl: string,
  request: SearchQueryBody,
): Promise<ScResponse> {
  return call<ScResponse>(
    userId,
    `/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    request,
  );
}

/** What Google's index says about one page (the URL Inspection API's indexStatusResult). */
export type IndexStatus = {
  /** PASS (in Google), NEUTRAL (excluded), FAIL (an error), or unspecified. */
  verdict?: string;
  /** Google's own words, e.g. "Submitted and indexed" or "Crawled - currently not indexed". */
  coverageState?: string;
  robotsTxtState?: string;
  indexingState?: string;
  lastCrawlTime?: string;
  pageFetchState?: string;
  googleCanonical?: string;
  userCanonical?: string;
  crawledAs?: string;
};

/**
 * Whether Google has a page in its index (the URL Inspection API, read-only scope): the
 * version Google already has, not a live test. Google allows 2,000 checks per property a day.
 */
export async function inspectUrl(
  userId: string,
  siteUrl: string,
  inspectionUrl: string,
): Promise<{ status: IndexStatus; link: string | null }> {
  const body = await call<{
    inspectionResult?: { indexStatusResult?: IndexStatus; inspectionResultLink?: string };
  }>(userId, INSPECT_URL, { inspectionUrl, siteUrl, languageCode: "en-US" });
  return {
    status: body.inspectionResult?.indexStatusResult ?? {},
    link: body.inspectionResult?.inspectionResultLink ?? null,
  };
}

/** A sitemap as Search Console lists it (sitemaps.list, read-only). */
export type SitemapEntry = {
  path?: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  isSitemapsIndex?: boolean;
  type?: string;
  warnings?: string;
  errors?: string;
  contents?: { type?: string; submitted?: string; indexed?: string }[];
};

/** The sitemaps sent to Search Console for a property, with when Google last read them. */
export async function listSitemaps(userId: string, siteUrl: string): Promise<SitemapEntry[]> {
  const body = await call<{ sitemap?: SitemapEntry[] }>(
    userId,
    `/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
  );
  return body.sitemap ?? [];
}
