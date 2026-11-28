import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { EVENT_NAME, eventInfo } from "@/config/events";
import { metricChanges } from "@/lib/changes/breakdown";
import { customerCounts } from "@/lib/customers/counts";
import type { Site } from "@/lib/db/schema";
import { loadReports } from "@/lib/ga4/data";
import { deriveStats } from "@/lib/ga4/derive";
import { eventDetail } from "@/lib/ga4/event-detail";
import { eventSections } from "@/lib/ga4/event-rows";
import { comparisonGap, rangeLabel, type RangeType } from "@/lib/ga4/ranges";
import { getLiveCount } from "@/lib/ga4/realtime";
import { goalEvents, type ReportName } from "@/lib/ga4/reports";
import { paramsFor } from "@/lib/ga4/cache";
import { pointLabel } from "@/lib/charts/series";
import { loadSearch } from "@/lib/search-console/data";
import { siteList } from "@/lib/sites/access";
import { siteName } from "@/lib/sites/label";
import { getUserSites } from "@/lib/sites/sites";
import { takeCall } from "./limits";
import { change, topSearches } from "./shape";
import {
  ENDED,
  countCall,
  fail,
  inspectPage,
  inspectionFields,
  limit,
  numberLine,
  ok,
  period,
  periodInput,
  prepare,
  prepareEach,
  problemNote,
  site,
  siteInfo,
  siteOrAll,
  sitePageUrl,
  type McpUser,
} from "./kit";

/**
 * SimpleDash's MCP tools (docs/SPEC.md section 32): read-only questions about the signed-in
 * user's own sites, answered from the same cached reports as the dashboard. No raw report or
 * free-form query is exposed: an assistant can ask far more than a person clicks, and
 * Google's quota is shared with the dashboard.
 */

/** One site's main numbers for a period (get_overview). */
async function overviewFor(
  s: Site,
  r: RangeType,
): Promise<{ error: string } | { summary: string; data: Record<string, unknown> }> {
  const names: ReportName[] = ["totals", "series", "actions"];
  if (s.salePage) names.push("sale_page_total");
  const [result, live] = await Promise.all([
    loadReports(s, r, names),
    getLiveCount(s).catch(() => null),
  ]);
  const rep = result.reports;
  const totals = rep.totals?.data ?? null;
  if (!totals) return { error: problemNote(result.problem) ?? "No numbers for this period yet." };
  const comparable = comparisonGap(result.window, s.propertyCreatedAt) === null;
  const stats = deriveStats(totals, rep.actions?.data ?? null, s.signupEvent, comparable, {
    event: s.saleEvent,
    page: s.salePage,
    pageTotal: rep.sale_page_total?.data ?? null,
  })!;
  const series = rep.series?.data ?? null;
  const data = {
    site: siteInfo(s),
    period: period(result.window, r, s),
    visitors: numberLine(totals.current.visitors, totals.previous.visitors, comparable),
    pageViews: numberLine(totals.current.pageViews, totals.previous.pageViews, comparable),
    avgTimeSeconds: stats.avgTime.value === null ? null : Math.round(stats.avgTime.value),
    signups: s.signupEvent
      ? {
          event: s.signupEvent,
          value: stats.signups?.value ?? null,
          changePercent: stats.signups?.change ?? null,
        }
      : "No signup event chosen yet (Settings → the site → What counts as a signup?).",
    sales:
      s.saleEvent || s.salePage
        ? {
            countedAs: s.saleEvent ? `event ${s.saleEvent}` : `views of ${s.salePage}`,
            value: stats.sales?.value ?? null,
            changePercent: stats.sales?.change ?? null,
          }
        : "Nothing counts as a sale yet.",
    visitorsOverTime: series
      ? series.points.map((p) => ({
          when: pointLabel(p.key, series.granularity),
          visitors: p.visitors,
        }))
      : null,
    rightNow: live ? { visitors: live.total, inTheLastMinutes: live.minutes } : null,
    note: problemNote(result.problem),
  };
  const v = data.visitors!;
  return {
    summary: `${siteName(s)}, ${rangeLabel(r)}: ${v.value} visitors${v.changePercent !== null ? ` (${v.changePercent >= 0 ? "+" : ""}${v.changePercent}% vs the period before)` : ""}.`,
    data,
  };
}

// ── The tools ───────────────────────────────────────────────────────────

export function registerTools(server: McpServer, user: McpUser, ended: boolean) {
  const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    "list_sites",
    {
      title: "List sites",
      description:
        "The Google Analytics sites in this SimpleDash account, with their id, address, time zone, and what counts as their signup and sale. Call this first when the person has several sites.",
      inputSchema: z.object({}),
      annotations: readOnly,
    },
    async () => {
      if (ended) return fail(ENDED);
      const call = takeCall(user.id);
      if (!call.ok)
        return fail(`Too many questions this hour. Try again in ${call.retryMinutes} minutes.`);
      countCall(user.id);
      const sites = siteList(await getUserSites(user.id));
      const data = {
        sites: sites.map((s) => ({
          ...siteInfo(s),
          main: s.isActive,
          timeZone: s.timeZone,
          googleAccess:
            s.status === "ok" ? "ok" : s.status === "needs_reconnect" ? "ended" : "no access",
          signupEvent: s.signupEvent,
          sale: s.saleEvent
            ? { event: s.saleEvent }
            : s.salePage
              ? { pageViews: s.salePage }
              : null,
          searchConsole: !!s.searchConsoleUrl,
        })),
      };
      return ok(
        sites.length === 0
          ? "No Google Analytics site yet."
          : `${sites.length} ${sites.length === 1 ? "site" : "sites"}.`,
        data,
      );
    },
  );

  server.registerTool(
    "get_overview",
    {
      title: "Overview",
      description:
        'A site\'s main numbers for a period, each against the period before: visitors (GA4 active users), page views, average time per visitor, signups and sales (when chosen), visitors over time, and how many people are on the site right now. Start here for "how is my site doing?". With site "all", every site at once.',
      inputSchema: z.object({ ...periodInput, site: siteOrAll }),
      annotations: readOnly,
    },
    async (input) => {
      if (input.site?.trim().toLowerCase() === "all") {
        const each = await prepareEach(user, ended, input);
        if ("error" in each) return fail(each.error);
        const answers = await Promise.all(
          each.map(async (e) => {
            if ("error" in e) return { site: siteInfo(e.site), error: e.error };
            const one = await overviewFor(e.site, e.range);
            return "error" in one ? { site: siteInfo(e.site), error: one.error } : one.data;
          }),
        );
        return ok(`${answers.length} sites.`, { sites: answers });
      }
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const one = await overviewFor(ready.site, ready.range);
      return "error" in one ? fail(one.error) : ok(one.summary, one.data);
    },
  );

  server.registerTool(
    "get_sources",
    {
      title: "Sources",
      description:
        "Where visitors came from, against the period before: by source (google, chatgpt.com, Direct…), by channel (GA4's default channel group), or AI assistants only.",
      inputSchema: z.object({
        ...periodInput,
        by: z
          .enum(["source", "channel", "ai"])
          .optional()
          .describe("source (default), channel or ai."),
        limit,
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const by = input.by ?? "source";
      const n = input.limit ?? 20;
      const names: ReportName[] =
        by === "source"
          ? ["sources"]
          : by === "channel"
            ? ["channels"]
            : ["ai_sources", "ai_pages"];
      const result = await loadReports(s, r, names);
      const rep = result.reports;
      const rows =
        by === "source"
          ? (rep.sources?.data?.rows ?? []).slice(0, n).map((x) => ({
              source: x.label,
              visitors: x.visitors,
              before: x.previous,
              changePercent: change(x.visitors, x.previous),
            }))
          : by === "channel"
            ? (rep.channels?.data?.rows ?? [])
                .slice(0, n)
                .map((x) => ({ channel: x.label, visitors: x.visitors }))
            : (rep.ai_sources?.data?.rows ?? [])
                .slice(0, n)
                .map((x) => ({ assistant: x.assistant, visitors: x.visitors }));
      const data = {
        site: siteInfo(s),
        period: period(result.window, r, s),
        by,
        rows,
        ...(by === "ai" ? { landedOn: (rep.ai_pages?.data?.rows ?? []).slice(0, n) } : {}),
        note: problemNote(result.problem),
      };
      return ok(`${rows.length} rows by ${by}, busiest first.`, data);
    },
  );

  server.registerTool(
    "get_pages",
    {
      title: "Pages",
      description:
        "The most viewed pages (views and visitors), or the landing pages where visits started (visitors).",
      inputSchema: z.object({
        ...periodInput,
        by: z.enum(["viewed", "landing"]).optional().describe("viewed (default) or landing."),
        limit,
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const by = input.by ?? "viewed";
      const n = input.limit ?? 20;
      const result = await loadReports(s, r, by === "viewed" ? ["pages"] : ["landing"]);
      const rows =
        by === "viewed"
          ? (result.reports.pages?.data?.rows ?? []).slice(0, n)
          : (result.reports.landing?.data?.rows ?? []).slice(0, n);
      return ok(`${rows.length} ${by === "viewed" ? "pages" : "landing pages"}, busiest first.`, {
        site: siteInfo(s),
        period: period(result.window, r, s),
        by,
        rows,
        note: problemNote(result.problem),
      });
    },
  );

  server.registerTool(
    "get_audience",
    {
      title: "Audience",
      description: "Visitors by country, city, device type, browser or operating system.",
      inputSchema: z.object({
        ...periodInput,
        by: z
          .enum(["country", "city", "device", "browser", "system"])
          .optional()
          .describe("country (default), city, device, browser or system."),
        limit,
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const by = input.by ?? "country";
      const n = input.limit ?? 20;
      const report: ReportName = (
        {
          country: "countries",
          city: "cities",
          device: "devices",
          browser: "browsers",
          system: "systems",
        } as const
      )[by];
      const result = await loadReports(s, r, [report]);
      const raw =
        (result.reports[report]?.data as { rows: Record<string, unknown>[] } | null)?.rows ?? [];
      const rows = raw.slice(0, n).map((x) => ({
        [by]: (x.label ?? x.name ?? x.city) as string,
        visitors: x.visitors as number,
      }));
      return ok(`${rows.length} rows by ${by}.`, {
        site: siteInfo(s),
        period: period(result.window, r, s),
        by,
        rows,
        note: problemNote(result.problem),
      });
    },
  );

  server.registerTool(
    "get_actions",
    {
      title: "Actions (events)",
      description:
        "Every event Google Analytics recorded, in plain words: how many times, by how many people (and their share of visitors), the change against the period before, key events, and which events count as the signup and sale. With `event`, one event's detail: per day, the pages where it happened, where those visits came from and its own breakdown (e.g. the sites outbound clicks went to).",
      inputSchema: z.object({
        ...periodInput,
        event: z
          .string()
          .max(40)
          .optional()
          .describe("A GA4 event name for its detail, e.g. form_submit."),
      }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      if (input.event) {
        if (!EVENT_NAME.test(input.event)) return fail("That isn't a GA4 event name.");
        const dimension = eventInfo(input.event).detail?.dimension ?? null;
        const names: ReportName[] = ["actions", "event_days", "event_pages", "event_sources"];
        if (dimension) names.push("event_extra");
        const result = await loadReports(s, r, names, {
          params: { detailEvent: input.event, detailDimension: dimension },
        });
        const rep = result.reports;
        const detail = eventDetail(input.event, {
          actions: rep.actions?.data ?? null,
          days: rep.event_days?.data ?? null,
          pages: rep.event_pages?.data ?? null,
          sources: rep.event_sources?.data ?? null,
          extra: rep.event_extra?.data ?? null,
        });
        return ok(
          `${detail.label} (${detail.name}): ${detail.count} times by ${detail.people} people.`,
          {
            site: siteInfo(s),
            period: period(result.window, r, s),
            ...detail,
            points: detail.points.map((p) => ({
              when: pointLabel(p.key, result.window.granularity),
              count: p.count,
            })),
            note: problemNote(result.problem),
          },
        );
      }
      const result = await loadReports(s, r, ["totals", "actions"]);
      const actions = result.reports.actions?.data;
      if (!actions) return fail(problemNote(result.problem) ?? "No events for this period yet.");
      const comparable = comparisonGap(result.window, s.propertyCreatedAt) === null;
      const sections = eventSections(actions, {
        signupEvent: s.signupEvent,
        saleEvent: s.saleEvent,
        visitors: result.reports.totals?.data?.current.visitors ?? null,
        comparable,
      });
      const data = {
        site: siteInfo(s),
        period: period(result.window, r, s),
        groups: sections.map((g) => ({
          group: g.title,
          events: g.rows.map((x) => ({
            event: x.name,
            meaning: x.label,
            count: x.count,
            before: x.previous,
            people: x.people,
            shareOfVisitorsPercent: x.share,
            changePercent: x.change,
            note:
              x.trend === "stopped"
                ? "none this period (tracking may have stopped)"
                : x.trend === "new"
                  ? "new: none the period before"
                  : null,
            keyEvent: x.key,
            countsAs: x.role,
          })),
        })),
        complete: actions.complete,
        note: problemNote(result.problem),
      };
      return ok(
        `${sections.reduce((a, g) => a + g.rows.length, 0)} events in ${sections.length} groups.`,
        data,
      );
    },
  );

  server.registerTool(
    "what_changed",
    {
      title: "What changed",
      description:
        "Which sources moved visitors, signups and sales against the period before, and the landing pages behind each move, plus the Google searches whose clicks moved (when Search Console is connected). Counts only: it never says why.",
      inputSchema: z.object(periodInput),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const names: ReportName[] = [
        "totals",
        "sources",
        "actions",
        "change_paths",
        ...(goalEvents(paramsFor(s)).length > 0 ? (["change_goals"] as const) : []),
        ...(s.salePage ? (["change_sale_page"] as const) : []),
      ];
      const [result, search] = await Promise.all([
        loadReports(s, r, names),
        s.searchConsoleUrl ? loadSearch(s, r).catch(() => null) : null,
      ]);
      const rep = result.reports;
      const ready2 = search?.kind === "ready" ? search : null;
      const metrics = metricChanges(
        {
          totals: rep.totals?.data ?? null,
          sources: rep.sources?.data ?? null,
          actions: rep.actions?.data ?? null,
          paths: rep.change_paths?.data ?? null,
          goals: rep.change_goals?.data ?? null,
          salePageCells: rep.change_sale_page?.data ?? null,
        },
        {
          signupEvent: s.signupEvent,
          saleEvent: s.saleEvent,
          salePage: s.salePage,
          goals: true,
          search: ready2?.insights.changed ?? null,
        },
      );
      const data = {
        site: siteInfo(s),
        period: period(result.window, r, s),
        metrics: metrics.map((m) => ({
          metric: m.label,
          total: m.breakdown.total,
          changePercent: m.breakdown.change,
          aboutTheSame: m.breakdown.steady,
          movers: m.breakdown.movers.map((x) => ({
            source: x.label,
            now: x.now,
            before: x.then,
            delta: x.delta,
            landingPages: x.pages.map((p) => ({
              page: p.label,
              now: p.now,
              before: p.then,
              delta: p.delta,
            })),
          })),
          googleSearch: m.google,
        })),
        note: problemNote(result.problem),
      };
      return ok(`What moved ${metrics.map((m) => m.label.toLowerCase()).join(", ")}.`, data);
    },
  );

  server.registerTool(
    "what_brings_customers",
    {
      title: "What brings customers",
      description:
        "For signups and sales: where the people first found the site (GA4's first user source) next to the visit it happened on (session source), and the paths between the two. Needs a signup event or a sale to be chosen.",
      inputSchema: z.object(periodInput),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const goals = goalEvents(paramsFor(s)).length > 0;
      if (!goals && !s.salePage) {
        return fail(
          "Nothing counts as a signup or sale for this site yet: choose one in SimpleDash first.",
        );
      }
      const names: ReportName[] = [
        ...(goals ? (["goals_sources", "first_goals", "goal_paths"] as const) : []),
        ...(s.salePage
          ? (["sale_page_sources", "first_sale_page", "sale_page_paths"] as const)
          : []),
      ];
      const result = await loadReports(s, r, names);
      const rep = result.reports;
      const data = {
        goalsSources: rep.goals_sources?.data ?? null,
        pageSources: rep.sale_page_sources?.data ?? null,
        firstGoals: rep.first_goals?.data ?? null,
        firstPages: rep.first_sale_page?.data ?? null,
        goalPaths: rep.goal_paths?.data ?? null,
        pagePaths: rep.sale_page_paths?.data ?? null,
      };
      const metric = (event: string | null, page: string | null) => {
        const c = customerCounts(data, { event, page });
        return {
          bySource: c.sources
            .sort((a, b) => b.last - a.last || b.first - a.first)
            .slice(0, 20)
            .map((x) => ({
              source: x.label,
              firstVisit: c.hasFirst ? x.first : null,
              lastVisit: x.last,
            })),
          paths:
            c.paths
              ?.slice(0, 20)
              .map((p) => ({ from: p.firstLabel, to: p.lastLabel, count: p.count })) ?? null,
        };
      };
      return ok(
        "Signups and sales by where people first came from, and the visit it happened on.",
        {
          site: siteInfo(s),
          period: period(result.window, r, s),
          signups: s.signupEvent ? { event: s.signupEvent, ...metric(s.signupEvent, null) } : null,
          sales:
            s.saleEvent || s.salePage
              ? {
                  countedAs: s.saleEvent ?? `views of ${s.salePage}`,
                  ...metric(s.saleEvent, s.salePage),
                }
              : null,
          note: problemNote(result.problem),
        },
      );
    },
  );

  server.registerTool(
    "get_google_search",
    {
      title: "Google search",
      description:
        "From Search Console: clicks, times seen (impressions), click rate and average position against the period before, the top searches, searches close to page 1, and pages seen often but clicked less than the site's other pages at the same position. Search Console is usually 2 to 3 days behind.",
      inputSchema: z.object({ ...periodInput, limit }),
      annotations: readOnly,
    },
    async (input) => {
      const ready = await prepare(user, ended, input);
      if ("error" in ready) return fail(ready.error);
      const { site: s, range: r } = ready;
      const card = await loadSearch(s, r);
      if (card.kind === "not_connected") {
        return fail(
          "Search Console isn't connected for this site. Connect it in SimpleDash: Settings → the site → Google Search Console.",
        );
      }
      if (card.kind === "error")
        return fail(`Search Console couldn't be read right now (${card.problem}).`);
      const n = input.limit ?? 20;
      const rate = (t: { clicks: number; impressions: number }) =>
        t.impressions > 0 ? Math.round((t.clicks / t.impressions) * 1000) / 10 : null;
      const { current, previous } = card.overview;
      return ok(
        `Google search, ${card.window.current.start} to ${card.window.current.end}: ${current.clicks} clicks.`,
        {
          site: siteInfo(s),
          days: card.window.current,
          comparedWith: card.window.previous,
          clicks: {
            value: current.clicks,
            before: previous.clicks,
            changePercent: change(current.clicks, previous.clicks),
          },
          seen: {
            value: current.impressions,
            before: previous.impressions,
            changePercent: change(current.impressions, previous.impressions),
          },
          clickRatePercent: { value: rate(current), before: rate(previous) },
          averagePosition: { value: current.position, before: previous.position },
          topSearches: topSearches(card.insights.pageQueries, n),
          closeToPage1: card.insights.near.all.slice(0, n),
          seenNotClicked: card.insights.unclicked.pages.slice(0, n).map((p) => ({
            page: p.label,
            seen: p.impressions,
            clicks: p.clicks,
            clickRatePercent: Math.round(p.rate * 1000) / 10,
            position: p.position,
            siteClickRateAtThisPositionPercent: Math.round(p.siteRate * 1000) / 10,
          })),
          note: card.problem
            ? "Search Console didn't answer just now: these numbers are from the last refresh."
            : null,
        },
      );
    },
  );

  server.registerTool(
    "check_page_in_google",
    {
      title: "Is this page in Google?",
      description:
        "Whether Google has one page of the site in its index, from Search Console's URL Inspection: Google's verdict and status in its own words, the last crawl and the page Google picked as canonical. It reports the version Google has, not a live test.",
      inputSchema: z.object({
        site,
        url: z
          .string()
          .min(1)
          .max(2000)
          .describe("The page: a full address, or a path like /pricing."),
      }),
      annotations: { ...readOnly, openWorldHint: true },
    },
    async (input) => {
      const ready = await prepare(user, ended, { site: input.site });
      if ("error" in ready) return fail(ready.error);
      const s = ready.site;
      if (!s.searchConsoleUrl) {
        return fail(
          "Search Console isn't connected for this site, so Google's index can't be checked.",
        );
      }
      const pageUrl = sitePageUrl(s, input.url);
      if (!pageUrl) {
        return fail(
          `Give a full address on ${s.domain ?? "the site"} (https://…) or a path like /pricing.`,
        );
      }
      const checked = await inspectPage(user, s, pageUrl);
      if ("error" in checked) return fail(checked.error);
      const fields = inspectionFields(pageUrl, checked.result);
      return ok(
        `${pageUrl}: ${fields.status ?? (fields.inGoogle ? "in Google" : "not in Google")}.`,
        { site: siteInfo(s), ...fields },
      );
    },
  );
}
