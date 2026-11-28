import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Site } from "@/lib/db/schema";
import { runReportBatch } from "@/lib/ga4/clients";
import { comparisonGap, rangeWindow, type RangeType } from "@/lib/ga4/ranges";
import { querySearchAnalytics, type SearchProblem } from "@/lib/search-console/client";
import { searchDaysFor } from "@/lib/search-console/data";
import {
  cachedAnswer,
  freshFor,
  ga4Blocked,
  ga4ErrorText,
  searchBlocked,
  searchErrorText,
  searchProblemText,
} from "./explore";
import {
  analyticsAnswer,
  analyticsRequest,
  checkAnalytics,
  checkSearch,
  fieldMenu,
  searchAnswer,
  searchRequest,
  EXPLORE_LIMITS,
  GA4_BREAKDOWN_NAMES,
  GA4_MEASURE_NAMES,
  MATCHES,
  SEARCH_BREAKDOWN_NAMES,
  SEARCH_MATCHES,
  SEARCH_TYPES,
  type AnalyticsQuestion,
  type SearchQuestion,
} from "./fields";
import {
  countCall,
  ENDED,
  fail,
  ok,
  period,
  periodInput,
  prepareEach,
  siteInfo,
  siteOrAll,
  type McpUser,
  type ToolResult,
} from "./kit";

/**
 * The explore tools (docs/SPEC.md section 32.1): an assistant builds its own GA4 or Search
 * Console report from the menu in fields.ts. Answers are totals, cached like every report.
 */

const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

/** Runs one question per site; with site "all", every site in one answer. */
async function perSite(
  user: McpUser,
  ended: boolean,
  input: { site?: string; range?: string; start?: string; end?: string },
  run: (s: Site, r: RangeType) => Promise<Record<string, unknown> | { error: string }>,
): Promise<ToolResult> {
  const each = await prepareEach(user, ended, input);
  if ("error" in each) return fail(each.error);
  const answers = await Promise.all(
    each.map(async (e) => {
      if ("error" in e) return { site: siteInfo(e.site), error: e.error };
      const one = await run(e.site, e.range);
      return "error" in one && typeof one.error === "string" && Object.keys(one).length === 1
        ? { site: siteInfo(e.site), error: one.error }
        : one;
    }),
  );
  if (answers.length === 1) {
    const only = answers[0]!;
    if ("error" in only && typeof only.error === "string") return fail(only.error);
    const rows = (only as { rows?: unknown[] }).rows?.length ?? 0;
    return ok(`${rows} rows.`, only);
  }
  return ok(`${answers.length} sites.`, { sites: answers });
}

const filterSchema = z.object({
  field: z.enum(GA4_BREAKDOWN_NAMES),
  match: z.enum(MATCHES),
  value: z
    .string()
    .max(500)
    .optional()
    .describe("For is, is_not, contains, not_contains, starts_with, pattern."),
  values: z.array(z.string().max(200)).max(50).optional().describe("For one_of."),
});

const searchFilterSchema = z.object({
  field: z.enum(["search", "page", "country", "device", "result_type"]),
  match: z.enum(SEARCH_MATCHES),
  value: z.string().max(500),
});

export function registerExploreTools(server: McpServer, user: McpUser, ended: boolean) {
  server.registerTool(
    "list_fields",
    {
      title: "What can be asked",
      description:
        "The menu for explore_analytics and explore_search: every breakdown and measure in plain words, with Google's own name, the filters and the limits. Read it before building a report.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async () => {
      if (ended) return fail(ENDED);
      countCall(user.id);
      return ok("The breakdowns, measures and filters the explore tools take.", fieldMenu());
    },
  );

  server.registerTool(
    "explore_analytics",
    {
      title: "Explore Google Analytics",
      description: `Build any Google Analytics 4 report from the menu (list_fields): up to ${EXPLORE_LIMITS.breakdowns} breakdowns (e.g. landing_page, channel, country, device, event, day, week), up to ${EXPLORE_LIMITS.measures} measures (visitors, sessions, engagement_rate, page_views, avg_time_seconds, events, key_events, revenue…), filters, a minimum, sort, up to ${EXPLORE_LIMITS.rows} rows, any period, and compare with the period before. Use it for questions the other tools don't answer. With site "all", every site at once. Numbers are GA4's own; nothing is estimated.`,
      inputSchema: z.object({
        ...periodInput,
        site: siteOrAll,
        breakdowns: z
          .array(z.enum(GA4_BREAKDOWN_NAMES))
          .max(EXPLORE_LIMITS.breakdowns)
          .optional()
          .describe("What to break the numbers down by. None gives the totals."),
        measures: z.array(z.enum(GA4_MEASURE_NAMES)).min(1).max(EXPLORE_LIMITS.measures),
        filters: z
          .array(filterSchema)
          .max(EXPLORE_LIMITS.filters)
          .optional()
          .describe("All must match. A filter's field doesn't have to be a breakdown."),
        minimum: z
          .object({ measure: z.enum(GA4_MEASURE_NAMES), atLeast: z.number().min(0) })
          .optional()
          .describe("Leave out rows below this, e.g. visitors at least 10."),
        sort: z
          .object({
            by: z.enum([...GA4_BREAKDOWN_NAMES, ...GA4_MEASURE_NAMES]),
            direction: z.enum(["asc", "desc"]).optional(),
          })
          .optional()
          .describe(
            "Default: the first measure, highest first (a single time breakdown: in order).",
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(EXPLORE_LIMITS.rows)
          .optional()
          .describe("Rows (default 50)."),
        compare: z
          .boolean()
          .optional()
          .describe("Also the period before, with the change per row."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      const q: AnalyticsQuestion = {
        breakdowns: input.breakdowns ?? [],
        measures: input.measures,
        filters: input.filters,
        minimum: input.minimum,
        sort: input.sort,
        limit: input.limit,
        compare: input.compare,
      };
      const problem = checkAnalytics(q);
      if (problem) return fail(problem);
      return perSite(user, ended, input, async (s, r) => {
        const w = rangeWindow(r, s.timeZone);
        const gap = comparisonGap(w, s.propertyCreatedAt);
        const compared = !!q.compare && gap === null;
        const request = analyticsRequest(q, w.current, compared ? w.previous : null);
        const answer = await cachedAnswer({
          site: s,
          userId: user.id,
          report: "mcp_ga4",
          params: { property: s.propertyId, request },
          days: w.current,
          maxAgeMs: freshFor(w.endsToday || w.includesYesterday),
          blocked: ga4Blocked(s),
          fetch: async () =>
            analyticsAnswer(
              q,
              (await runReportBatch(s.userId, s.propertyId, [request]))[0]!,
              compared,
            ),
          onError: (error) => ga4ErrorText(s, error),
        });
        if (!answer.ok) return { error: answer.error };
        const notes = [...answer.data.notes];
        if (q.compare && !compared)
          notes.push(`No comparison: ${gap ?? "the period before isn't there"}.`);
        if (answer.note) notes.push(answer.note);
        return { site: siteInfo(s), period: period(w, r, s), compared, ...answer.data, notes };
      });
    },
  );

  server.registerTool(
    "explore_search",
    {
      title: "Explore Google search",
      description: `Build any Search Console report: up to ${EXPLORE_LIMITS.breakdowns} of search, page, country, device, day and result_type, with filters (e.g. search contains "pricing", page is https://…/blog), web, image, video or news results, sorted by clicks, seen, click_rate or position, up to ${EXPLORE_LIMITS.searchRows} rows, up to 16 months, and compare with the period before. Clicks, seen (impressions), click rate and average position come with every row. Days end on Search Console's newest finished day (usually 2 to 3 days ago). With site "all", every site with Search Console.`,
      inputSchema: z.object({
        ...periodInput,
        site: siteOrAll,
        breakdowns: z
          .array(z.enum(SEARCH_BREAKDOWN_NAMES))
          .max(EXPLORE_LIMITS.breakdowns)
          .optional()
          .describe("None gives the totals."),
        filters: z
          .array(searchFilterSchema)
          .max(EXPLORE_LIMITS.filters)
          .optional()
          .describe(
            "All must match. Countries are three-letter codes such as deu or usa; devices DESKTOP, MOBILE or TABLET.",
          ),
        type: z
          .enum(SEARCH_TYPES)
          .optional()
          .describe("Which results: web (default), image, video or news."),
        sort: z
          .object({
            by: z.enum(["clicks", "seen", "click_rate", "position"]),
            direction: z.enum(["asc", "desc"]).optional(),
          })
          .optional()
          .describe("Default: clicks, highest first (position: best first)."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(EXPLORE_LIMITS.searchRows)
          .optional()
          .describe("Rows (default 50)."),
        compare: z
          .boolean()
          .optional()
          .describe("Also the period before, with the change per row."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      const q: SearchQuestion = {
        breakdowns: input.breakdowns ?? [],
        filters: input.filters,
        sort: input.sort,
        limit: input.limit,
        compare: input.compare,
        type: input.type,
      };
      const problem = checkSearch(q);
      if (problem) return fail(problem);
      return perSite(user, ended, input, async (s, r) => {
        const blocked = searchBlocked(s);
        if (blocked) return { error: blocked };
        let days: Awaited<ReturnType<typeof searchDaysFor>>;
        try {
          days = await searchDaysFor(s, r);
        } catch (error) {
          return {
            error: searchProblemText(
              (error as { problem?: SearchProblem }).problem ?? "unavailable",
            ),
          };
        }
        const w = days.window;
        const compared = !!q.compare && w.comparable;
        const current = searchRequest(q, w.current, days.pageFilter);
        const previous = compared ? searchRequest(q, w.previous, days.pageFilter) : null;
        const answer = await cachedAnswer({
          site: s,
          userId: user.id,
          report: "mcp_search",
          params: { url: s.searchConsoleUrl, current, previous },
          days: w.current,
          maxAgeMs: freshFor(false) / 2,
          blocked: null,
          fetch: async () => {
            const [now, before] = await Promise.all([
              querySearchAnalytics(s.userId, s.searchConsoleUrl!, current),
              previous ? querySearchAnalytics(s.userId, s.searchConsoleUrl!, previous) : null,
            ]);
            return searchAnswer(q, now, before);
          },
          onError: (error) => searchErrorText(s, error),
        });
        if (!answer.ok) return { error: answer.error };
        const notes = [...answer.data.notes];
        if (w.shifted)
          notes.push(
            `Search Console's newest finished day is ${w.latestDay}, so the days end there.`,
          );
        if (w.clipped) notes.push("Search Console keeps 16 months, so the period starts later.");
        if (q.compare && !compared)
          notes.push("No comparison: the period before is older than Search Console's 16 months.");
        if (answer.note) notes.push(answer.note);
        return {
          site: siteInfo(s),
          days: w.current,
          comparedWith: compared ? w.previous : null,
          compared,
          ...answer.data,
          notes,
        };
      });
    },
  );
}
