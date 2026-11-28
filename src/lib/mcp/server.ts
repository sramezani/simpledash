import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import { registerTools, type McpUser } from "./tools";

/** What every assistant reads before using the tools (docs/SPEC.md section 32). */
export const MCP_INSTRUCTIONS = `SimpleDash reads the person's own Google Analytics 4 and Google Search Console, read-only, and answers in plain words.
- Numbers: Visitors = GA4 active users. Page views = GA4 views. Avg. time = engagement time per visitor. Signups and Sales = how many times the event the person chose happened (or views of their thank-you page). Actions = GA4 events. Clicks, Seen, Click rate, Position = Search Console clicks, impressions, CTR, average position.
- State what changed from the numbers. Never guess why something happened: SimpleDash and the tools don't know.
- null means Google has no number for it, not zero. Don't show it as 0.
- Periods end today, so far, except "yesterday". Today and yesterday are still updating: Google adds visits a few hours late.
- People who block Google Analytics or refuse cookies aren't counted.
- When the person has several sites, call list_sites first and say which site you're talking about.`;

/** One fresh server per request (the endpoint is stateless), for one signed-in user. */
export function buildMcpServer(user: McpUser, ended: boolean): McpServer {
  const server = new McpServer(
    { name: "simpledash", title: "SimpleDash", version: "1.0.0" },
    { instructions: MCP_INSTRUCTIONS },
  );
  registerTools(server, user, ended);
  return server;
}
