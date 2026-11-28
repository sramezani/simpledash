import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { lastWeekRange } from "@/lib/ga4/ranges";
import { siteList } from "@/lib/sites/access";
import { getUserSites } from "@/lib/sites/sites";
import type { McpUser } from "./kit";

/**
 * Ready-made questions (docs/SPEC.md section 32.1), shown as slash commands in Claude and as
 * prompts elsewhere. Each says which tools to call and keeps to SimpleDash's rule: the numbers
 * and what changed, never a guess about why.
 */

const RULES =
  "Use the numbers from the tools only. Say what changed, with the numbers; never guess why. A missing number is unknown, not zero.";

const user = (text: string) => ({
  messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
});

const siteArg = z
  .string()
  .max(200)
  .optional()
  .describe("Which site (its address); leave out for the main one.");

const forSite = (site: string | undefined) => (site ? ` for ${site}` : "");
const siteParam = (site: string | undefined) => (site ? ` with site "${site}"` : "");

export function registerPrompts(server: McpServer, mcpUser: McpUser) {
  async function lastWeek() {
    const sites = siteList(await getUserSites(mcpUser.id));
    return lastWeekRange(sites[0]?.timeZone ?? "UTC").split("..") as [string, string];
  }

  server.registerPrompt(
    "weekly_review",
    {
      title: "How did my sites do last week?",
      description:
        "Last week (Monday to Sunday) for every site, in plain words, with what changed.",
    },
    async () => {
      const [start, end] = await lastWeek();
      return user(
        `Using SimpleDash, review last week (${start} to ${end}) for my sites. Call list_sites, then for each site get_overview, what_changed and get_actions with start ${start} and end ${end}, and get_google_search where Search Console is connected. ${RULES} End with one thing worth looking at for each site.`,
      );
    },
  );

  server.registerPrompt(
    "weekly_seo_report",
    {
      title: "Weekly Google search report",
      description:
        "Last week's Google search: clicks, the searches and pages that moved, and what to work on.",
      argsSchema: z.object({ site: siteArg }),
    },
    async ({ site }) => {
      const [start, end] = await lastWeek();
      return user(
        `Using SimpleDash, write my weekly Google search report${forSite(site)} for ${start} to ${end}. Call get_google_search, then search_opportunities with section movers, then page_report${siteParam(site)}, all with start ${start} and end ${end}. Show clicks, seen, click rate and position against the week before, the searches and pages that rose and fell, and which pages from Google brought signups. ${RULES} End with the three pages most worth working on this week, each with the numbers behind it.`,
      );
    },
  );

  server.registerPrompt(
    "seo_quick_wins",
    {
      title: "Find my SEO quick wins",
      description:
        "Searches close to page one, pages with a low click rate for their position, and pages competing for one search.",
      argsSchema: z.object({ site: siteArg }),
    },
    async ({ site }) =>
      user(
        `Using SimpleDash, find my Google search quick wins${forSite(site)} for the last 30 days. Call search_opportunities${siteParam(site)}, then page_report for the pages it names, so you can see which of them bring signups. Group the answer into: searches close to page one, pages clicked less than my own pages at the same position (suggest a clearer title and description for each, written from the searches that show it), pages competing for the same search, and pages losing clicks month after month. ${RULES} Put the pages that also bring signups first.`,
      ),
  );

  server.registerPrompt(
    "index_audit",
    {
      title: "Are my pages in Google?",
      description: "Checks the most visited pages and the sitemaps in Google's index.",
      argsSchema: z.object({ site: siteArg }),
    },
    async ({ site }) =>
      user(
        `Using SimpleDash, check whether Google has my important pages${forSite(site)}. Call list_sitemaps, then pages_in_google with count 20${siteParam(site)}. List the pages that aren't in Google with Google's own reason, the sitemaps with errors or not read lately, and pages where Google chose a different canonical than mine. ${RULES} End with what to fix first.`,
      ),
  );

  server.registerPrompt(
    "launch_day",
    {
      title: "How is my launch going?",
      description:
        "Today so far: visitors right now, where they come from, what they do, against yesterday.",
      argsSchema: z.object({ site: siteArg }),
    },
    async ({ site }) =>
      user(
        `Using SimpleDash, tell me how my launch is going today${forSite(site)}. Call get_overview with range today, get_sources with range today, explore_analytics with breakdowns ["hour"] and measures ["visitors","sessions"] for range today, get_actions with range today, and get_overview with range yesterday to compare. Show visitors so far and right now, the sources sending the most people, the signups and sales so far, and the busiest hours. ${RULES} Today is still updating: say so.`,
      ),
  );

  server.registerPrompt(
    "monthly_update",
    {
      title: "Write my monthly update",
      description: "Last month's numbers as an email to a client or to investors.",
      argsSchema: z.object({
        site: siteArg,
        audience: z
          .enum(["investors", "client"])
          .optional()
          .describe("Who it's for (default investors)."),
      }),
    },
    async ({ site, audience }) =>
      user(
        `Using SimpleDash, write a short monthly update email for ${audience === "client" ? "my client" : "my investors"}${forSite(site)} about the last full month against the month before. Call get_overview, what_changed, get_sources and get_google_search for that month${siteParam(site)}, and what_brings_customers if signups or sales are set. Lead with visitors, signups and sales and their change, then the sources and pages behind the change, then Google search. ${RULES} Keep it under 200 words, plain and friendly, with the numbers in the text.`,
      ),
  );
}
