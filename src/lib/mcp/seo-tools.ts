import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Site } from "@/lib/db/schema";
import { runReportBatch } from "@/lib/ga4/clients";
import { loadReports } from "@/lib/ga4/data";
import { addDays, rangeWindow, type RangeType } from "@/lib/ga4/ranges";
import { listNotes } from "@/lib/notes/notes";
import {
  listSitemaps,
  querySearchAnalytics,
  type SearchProblem,
} from "@/lib/search-console/client";
import { searchDaysFor } from "@/lib/search-console/data";
import type { SearchWindow } from "@/lib/search-console/window";
import {
  cachedAnswer,
  freshFor,
  ga4Blocked,
  ga4ErrorText,
  searchBlocked,
  searchErrorText,
  searchProblemText,
} from "./explore";
import { searchRequest } from "./fields";
import {
  fail,
  inspectPage,
  inspectionFields,
  ok,
  period,
  periodInput,
  prepare,
  site,
  siteInfo,
  sitePageUrl,
  type McpUser,
} from "./kit";
import {
  closeToPageOne,
  competingPages,
  losingBlocks,
  losingPages,
  lowClickRate,
  movers,
  pageRows,
  queryPageRows,
  BLOCK_DAYS,
  OPPORTUNITY_SECTIONS,
  type OpportunitySection,
} from "./opportunities";
import { joinPageReport, pageReportRequests, type PageReportPart } from "./page-report";

/**
 * The SEO tools (docs/SPEC.md section 32.1): Search Console's quick wins, Google's index for
 * many pages, sitemaps, Search Console joined with GA4 per page, and the site's chart notes.
 */

const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const SEARCH_MAX_AGE = freshFor(false) / 2;

/** The Search Console days for a period, or why they can't be had. */
async function searchDays(
  s: Site,
  r: RangeType,
): Promise<{ window: SearchWindow; pageFilter: string | null } | { error: string }> {
  const blocked = searchBlocked(s);
  if (blocked) return { error: blocked };
  try {
    return await searchDaysFor(s, r);
  } catch (error) {
    return {
      error: searchProblemText((error as { problem?: SearchProblem }).problem ?? "unavailable"),
    };
  }
}

export function registerSeoTools(server: McpServer, user: McpUser, ended: boolean) {
  server.registerTool(
    "search_opportunities",
    {
      title: "Google search opportunities",
      description: `The SEO quick wins from Search Console, compared with the site's own numbers: close_to_page_one (searches at average position 4 to 20, most seen first), low_click_rate (pages clicked less than half as often as the site's other pages at about the same position), competing_pages (searches where two or more of the site's pages each get 10%+ of the impressions), movers (searches and pages whose clicks moved most against the period before) and losing_pages (pages whose clicks fell in each of four ${BLOCK_DAYS}-day blocks in a row). Counts only: never an estimate of clicks to gain. Default period: the last 30 days.`,
      inputSchema: z.object({
        ...periodInput,
        section: z
          .enum(["all", ...OPPORTUNITY_SECTIONS])
          .optional()
          .describe("One section, or all (default)."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe("Rows per section (default 10, or 50 for one section)."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, {
        ...input,
        range: input.range ?? (input.start || input.end ? undefined : "30d"),
      });
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const days = await searchDays(s, r);
      if ("error" in days) return fail(days.error);
      const w = days.window;
      const wanted: OpportunitySection[] =
        !input.section || input.section === "all" ? [...OPPORTUNITY_SECTIONS] : [input.section];
      const n = input.limit ?? (wanted.length === 1 ? 50 : 10);
      const ask = (breakdowns: ("search" | "page")[], d: { start: string; end: string }) =>
        searchRequest({ breakdowns }, d, days.pageFilter);
      const blocks = losingBlocks(w.latestDay, addDays);
      const requests = {
        queries: ask(["search", "page"], w.current),
        pages: ask(["page"], w.current),
        queriesBefore: wanted.includes("movers") ? ask(["search", "page"], w.previous) : null,
        pagesBefore: wanted.includes("movers") ? ask(["page"], w.previous) : null,
        blocks: wanted.includes("losing_pages") ? blocks.map((b) => ask(["page"], b)) : [],
      };
      // Bigger pages of rows for the quick wins: rarer searches matter here.
      requests.queries.rowLimit = 25_000;
      if (requests.queriesBefore) requests.queriesBefore.rowLimit = 25_000;
      const answer = await cachedAnswer({
        site: s,
        userId: user.id,
        report: "mcp_seo",
        params: { url: s.searchConsoleUrl, wanted, n, requests },
        days: w.current,
        maxAgeMs: SEARCH_MAX_AGE,
        blocked: null,
        fetch: async () => {
          const q = (req: ReturnType<typeof ask>) =>
            querySearchAnalytics(s.userId, s.searchConsoleUrl!, req);
          const [queries, pages, queriesBefore, pagesBefore, ...blockRows] = await Promise.all([
            q(requests.queries),
            q(requests.pages),
            requests.queriesBefore ? q(requests.queriesBefore) : null,
            requests.pagesBefore ? q(requests.pagesBefore) : null,
            ...requests.blocks.map(q),
          ]);
          const qp = queryPageRows(queries);
          const pr = pageRows(pages);
          const out: Record<string, unknown> = {};
          if (wanted.includes("close_to_page_one"))
            out.closeToPageOne = closeToPageOne(qp, s.domain, n);
          if (wanted.includes("low_click_rate")) out.lowClickRate = lowClickRate(pr, s.domain, n);
          if (wanted.includes("competing_pages"))
            out.competingPages = competingPages(qp, s.domain, n);
          if (wanted.includes("movers") && queriesBefore && pagesBefore) {
            out.movers = w.comparable
              ? movers(
                  { queries: qp, pages: pr },
                  { queries: queryPageRows(queriesBefore), pages: pageRows(pagesBefore) },
                  s.domain,
                  n,
                )
              : "No comparison: the period before is older than Search Console's 16 months.";
          }
          if (wanted.includes("losing_pages")) {
            out.losingPages = losingPages(
              blocks.map((b, i) => ({ ...b, pages: pageRows(blockRows[i]!) })),
              s.domain,
              n,
            );
          }
          return out;
        },
        onError: (error) => searchErrorText(s, error),
      });
      if (!answer.ok) return fail(answer.error);
      return ok(`Google search opportunities, ${w.current.start} to ${w.current.end}.`, {
        site: siteInfo(s),
        days: w.current,
        comparedWith: w.comparable ? w.previous : null,
        ...answer.data,
        notes: [
          "Positions are Google's average for the days; impressions and clicks are Search Console's own.",
          ...(answer.note ? [answer.note] : []),
        ],
      });
    },
  );

  server.registerTool(
    "pages_in_google",
    {
      title: "Are these pages in Google?",
      description:
        "Checks up to 20 pages in Google's index at once (Search Console URL Inspection): the pages given, or else the site's most viewed pages in Google Analytics over the last 30 days, which finds pages people visit that Google doesn't have. Each page uses one of the day's 50 page checks unless it was checked in the last day.",
      inputSchema: z.object({
        site,
        pages: z
          .array(z.string().min(1).max(2000))
          .max(20)
          .optional()
          .describe("Full addresses or paths like /pricing. Leave out for the most viewed pages."),
        count: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("How many of the most viewed pages (default 10)."),
      }),
      annotations: { ...readOnly, openWorldHint: true },
    },
    async (input) => {
      const ready = await prepare(user, ended, { site: input.site });
      if ("error" in ready) return fail(ready.error);
      const s = ready.site;
      const blocked = searchBlocked(s);
      if (blocked) return fail(blocked);
      let paths = input.pages;
      if (!paths?.length) {
        const result = await loadReports(s, "30d", ["pages"]);
        paths = (result.reports.pages?.data?.rows ?? [])
          .map((p) => p.path)
          .filter((p) => p.startsWith("/"))
          .slice(0, input.count ?? 10);
        if (paths.length === 0)
          return fail("Google Analytics has no page views for the last 30 days to check.");
      }
      const urls = paths.map((p) => ({ asked: p, url: sitePageUrl(s, p) }));
      const results: Record<string, unknown>[] = [];
      // A few at a time: Google allows 600 checks a minute per site.
      for (let i = 0; i < urls.length; i += 4) {
        const chunk = await Promise.all(
          urls.slice(i, i + 4).map(async ({ asked, url }) => {
            if (!url) return { page: asked, error: `Not a page on ${s.domain ?? "the site"}.` };
            const checked = await inspectPage(user, s, url);
            return "error" in checked
              ? { page: url, error: checked.error }
              : inspectionFields(url, checked.result);
          }),
        );
        results.push(...chunk);
      }
      const inGoogle = results.filter((r) => r.inGoogle === true).length;
      const checked = results.filter((r) => typeof r.inGoogle === "boolean").length;
      return ok(`${inGoogle} of ${checked} pages checked are in Google.`, {
        site: siteInfo(s),
        checked,
        inGoogle,
        notInGoogle: checked - inGoogle,
        pages: results,
      });
    },
  );

  server.registerTool(
    "list_sitemaps",
    {
      title: "Sitemaps",
      description:
        "The sitemaps sent to Search Console for the site: when each was sent and last read by Google, whether it's still waiting, its errors and warnings, and how many addresses it lists. Read-only: SimpleDash never sends or removes a sitemap.",
      inputSchema: z.object({ site }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, { site: input.site });
      if ("error" in ready) return fail(ready.error);
      const s = ready.site;
      const today = new Date().toISOString().slice(0, 10);
      const answer = await cachedAnswer({
        site: s,
        userId: user.id,
        report: "mcp_sitemaps",
        params: { url: s.searchConsoleUrl },
        days: { start: today, end: today },
        maxAgeMs: 6 * 60 * 60 * 1000,
        blocked: searchBlocked(s),
        fetch: async () =>
          (await listSitemaps(s.userId, s.searchConsoleUrl!)).map((m) => ({
            sitemap: m.path ?? null,
            sent: m.lastSubmitted ?? null,
            lastReadByGoogle: m.lastDownloaded ?? null,
            waiting: m.isPending ?? false,
            isIndexOfSitemaps: m.isSitemapsIndex ?? false,
            errors: Number(m.errors ?? 0),
            warnings: Number(m.warnings ?? 0),
            addresses: (m.contents ?? []).map((c) => ({
              type: c.type ?? null,
              listed: Number(c.submitted ?? 0),
            })),
          })),
        onError: (error) => searchErrorText(s, error),
      });
      if (!answer.ok) return fail(answer.error);
      return ok(`${answer.data.length} sitemaps.`, {
        site: siteInfo(s),
        sitemaps: answer.data,
        notes: [
          "Google no longer reports how many addresses of a sitemap are indexed: use pages_in_google for that.",
          ...(answer.note ? [answer.note] : []),
        ],
      });
    },
  );

  server.registerTool(
    "page_report",
    {
      title: "Google search to signups, per page",
      description:
        "Search Console and Google Analytics together, per page: Google's clicks, seen (impressions), click rate and position for the page, next to the visitors who came from Google search and landed on it (GA4), how engaged those visits were, and the signups, sales and revenue in them. Shows which pages rank and bring customers, and which rank and bring none. GA4 can't tie one search to a signup, only the page. Default period: the last 30 days.",
      inputSchema: z.object({
        ...periodInput,
        page: z
          .string()
          .max(2000)
          .optional()
          .describe("Just this page (a path like /pricing or a full address)."),
        sort: z
          .enum(["clicks", "visitors", "signups", "sales"])
          .optional()
          .describe("Default clicks."),
        limit: z.number().int().min(1).max(200).optional().describe("Pages (default 30)."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, {
        ...input,
        range: input.range ?? (input.start || input.end ? undefined : "30d"),
      });
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const days = await searchDays(s, r);
      if ("error" in days) return fail(days.error);
      const gaBlocked = ga4Blocked(s);
      if (gaBlocked) return fail(gaBlocked);
      const w = days.window;
      const goals = { signupEvent: s.signupEvent, saleEvent: s.saleEvent, salePage: s.salePage };
      const ga = pageReportRequests(w.current, goals);
      const sc = searchRequest({ breakdowns: ["page"] }, w.current, days.pageFilter);
      const answer = await cachedAnswer({
        site: s,
        userId: user.id,
        report: "mcp_pages",
        params: { property: s.propertyId, url: s.searchConsoleUrl, ga, sc },
        days: w.current,
        maxAgeMs: SEARCH_MAX_AGE,
        blocked: null,
        fetch: async () => {
          let gaResponses;
          try {
            gaResponses = await runReportBatch(
              s.userId,
              s.propertyId,
              ga.map((g) => g.request),
            );
          } catch (error) {
            throw Object.assign(new Error(await ga4ErrorText(s, error)), { fromGa4: true });
          }
          const search = await querySearchAnalytics(s.userId, s.searchConsoleUrl!, sc);
          const byPart: Partial<Record<PageReportPart, (typeof gaResponses)[number]>> = {};
          ga.forEach((g, i) => (byPart[g.part] = gaResponses[i]));
          return { pages: pageRows(search), ga: byPart };
        },
        onError: async (error) =>
          (error as { fromGa4?: boolean }).fromGa4
            ? (error as Error).message
            : searchErrorText(s, error),
      });
      if (!answer.ok) return fail(answer.error);
      const joined = joinPageReport(answer.data.pages, answer.data.ga, goals, s.domain, {
        limit: input.limit ?? 30,
        page: input.page ?? null,
        sort: input.sort,
      });
      return ok(`${joined.rows.length} pages, ${w.current.start} to ${w.current.end}.`, {
        site: siteInfo(s),
        days: w.current,
        signupsCountedAs: s.signupEvent ?? "No signup event chosen yet.",
        salesCountedAs: s.saleEvent
          ? `event ${s.saleEvent}`
          : s.salePage
            ? `views of ${s.salePage}`
            : "Nothing counts as a sale yet.",
        pages: joined.rows,
        pagesInAll: joined.pagesInAll,
        notes: [
          "Google's clicks and GA4's visitors are counted differently (GA4 misses people who block it or decline cookies), so they rarely match.",
          "Search Console counts days in California time, GA4 in the site's time zone.",
          "Signups and sales are those in visits that came from Google search and started on the page.",
          ...(joined.revenueSeen
            ? []
            : ["No purchase revenue from Google search visits in these days."]),
          ...(answer.note ? [answer.note] : []),
        ],
      });
    },
  );

  server.registerTool(
    "list_notes",
    {
      title: "Chart notes",
      description:
        'The notes the person put on the site\'s chart in SimpleDash for a period (e.g. "Launched on Product Hunt", a price change), by day. Use them to line up numbers before and after an event. Read-only.',
      inputSchema: z.object(periodInput),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, {
        ...input,
        range: input.range ?? (input.start || input.end ? undefined : "12m"),
      });
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const w = rangeWindow(r, s.timeZone);
      const notes = await listNotes(s.id, w.current.start, w.current.end);
      return ok(`${notes.length} notes.`, {
        site: siteInfo(s),
        period: period(w, r, s),
        notes: notes.map((n) => ({ day: n.day, note: n.text })),
      });
    },
  );
}
