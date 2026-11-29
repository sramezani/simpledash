import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import type { McpUser } from "./kit";
import { registerExploreTools } from "./explore-tools";
import { registerPrompts } from "./prompts";
import { registerSeoTools } from "./seo-tools";
import { registerTools } from "./tools";

/**
 * What every assistant reads before using the tools (docs/SPEC.md section 32). Advice on which
 * tool to use when lives here, never in a tool's description: directories (Claude's) ask that
 * descriptions only say what a tool returns.
 */
export const MCP_INSTRUCTIONS = `SimpleDash reads the person's own Google Analytics 4 and Google Search Console, read-only, and answers in plain words.
- Numbers: Visitors = GA4 active users. Page views = GA4 views. Avg. time = engagement time per visitor. Signups and Sales = how many times the event the person chose happened (or views of their thank-you page). Actions = GA4 events. Clicks, Seen, Click rate, Position = Search Console clicks, impressions, CTR, average position.
- State what changed from the numbers. Never guess why something happened: SimpleDash and the tools don't know.
- null means Google has no number for it, not zero. Don't show it as 0.
- Periods end today, so far, except "yesterday". Today and yesterday are still updating: Google adds visits a few hours late.
- People who block Google Analytics or refuse cookies aren't counted.
- When the person has several sites, call list_sites first and say which site you're talking about. A tool's site input takes a site's id or address from list_sites. site "all" on get_overview, explore_analytics and explore_search asks every site at once.
- For "how is my site doing?", start with get_overview.
- The ready tools answer common questions. For anything else, build a report: explore_analytics (GA4) or explore_search (Search Console). Read list_fields first: it's the menu those two build from. search_opportunities has the SEO quick wins, page_report joins Google search with visitors, signups and sales per page, pages_in_google and list_sitemaps check Google's index.
- list_notes has the person's chart notes (launches, price changes): use them to line up numbers before and after an event.
- Explore answers carry Google's own notes (rows cut off, "(other)" rows, hidden small numbers): pass them on.`;

/** One fresh server per request (the endpoint is stateless), for one signed-in user. */
export function buildMcpServer(user: McpUser, ended: boolean): McpServer {
  const server = new McpServer(
    { name: "simpledash", title: "SimpleDash", version: "1.2.0" },
    { instructions: MCP_INSTRUCTIONS },
  );
  registerTools(server, user, ended);
  registerExploreTools(server, user, ended);
  registerSeoTools(server, user, ended);
  registerPrompts(server, user);
  return server;
}
