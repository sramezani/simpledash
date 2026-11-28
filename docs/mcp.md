# AI assistants (MCP)

How SimpleDash works inside Claude, ChatGPT, Claude Code, Codex, Cursor and other AI assistants. The plan is in `docs/SPEC.md` section 32; the sign-in side is in `docs/auth.md` ("AI assistants").

People paste one link, `https://simpledash.app/mcp`, into their assistant, sign in with their SimpleDash account and press Allow. The assistant can then answer questions like "How did my sites do last week?" from the same cached numbers as the dashboard. It costs SimpleDash no AI fees: the assistant's own model does the talking.

**The rules:** read-only, plain words, the same cache and limits as the dashboard, and nothing stored about what people ask.

## Files

| File | What it does | Tested |
| --- | --- | --- |
| `src/app/mcp/route.ts` | The endpoint: token check (`requireMcpAuth`), consent check, access check, then the MCP server for this request | checked on a local database |
| `src/lib/mcp/server.ts` | `buildMcpServer` and `MCP_INSTRUCTIONS`, what every assistant reads first | |
| `src/lib/mcp/tools.ts` | The 10 tools and the `weekly_review` prompt, the usage count, the page-in-Google cache | |
| `src/lib/mcp/shape.ts` | Finding the site and range from a tool's input, changes, top searches, the text answer | yes |
| `src/lib/mcp/limits.ts` | Per-user limits, in memory | yes |
| `src/lib/mcp/resource.ts` | The resource address (`APP_URL/mcp`) and the `mcp:read` scope | |
| `src/lib/mcp/connections.ts` | Connected assistants for Settings, and Disconnect | |
| `src/lib/search-console/client.ts` | `inspectUrl`: Search Console's URL Inspection API | |
| `src/app/(app)/settings/assistants/page.tsx`, `src/components/settings/assistants-settings.tsx` | Settings → AI assistants | |
| `src/app/actions/assistants.ts` | The Disconnect server action | |
| `src/components/marketing/ask-assistant.tsx` | The landing page section | |
| `content/docs/ai-assistants.mdx`, `content/guides/connect-google-analytics-to-*.mdx`, `content/guides/google-analytics-mcp-server.mdx` | Help pages | content tests |

## The endpoint

- `POST /mcp` (and `GET`, `DELETE` for the protocol), Streamable HTTP, **stateless**: a new MCP server per request, so any server process can answer. The SDK (`@modelcontextprotocol/server` 2.4.0) speaks the 2026-07-28 protocol and falls back for 2025-era clients.
- **Without a valid token:** 401 with `WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource/mcp"`, which starts the sign-in in the assistant.
- **With a token:** Better Auth checks the signature, issuer, audience (`/mcp`), expiry and `azp`. Then:
  - the person's consent for that assistant must still exist, or it's a 401 "This assistant was disconnected" (Disconnect works at once, though a token lives an hour)
  - if the free trial has ended, every tool answers with an error that says so and links Plan & billing
- The route is dynamic, never cached, and not in `src/proxy.ts`'s matcher.

## Tools

Every tool is marked read-only (`readOnlyHint: true`), checks its input with Zod, and returns a short text in plain words plus `structuredContent`. Every tool except `list_sites` takes:

- `site`: a site's ID or domain from `list_sites`; optional when there's one site
- `range`: `today`, `yesterday`, `7d`, `30d`, `12m`, or `start` and `end` dates (at most `MAX_CUSTOM_DAYS`, never in the future)

| Tool | Answers |
| --- | --- |
| `list_sites` | The sites: name, domain, time zone, whether Search Console is on, the chosen signup and sale |
| `get_overview` | Visitors, page views, avg. time, signups and sales against the period before, a daily or hourly line, and right now |
| `get_sources` | Sources, channels and AI assistants that sent visitors |
| `get_pages` | Top pages and landing pages |
| `get_audience` | Countries, cities, devices, browsers and systems |
| `get_actions` | Every event with its plain name, people and change; with `event`, that event's days, pages, sources and extra breakdown |
| `what_changed` | The sources and landing pages that moved, with signups and sales; searches whose clicks moved |
| `what_brings_customers` | First and last visit sources for signups and sales, landing pages, and days from first visit |
| `get_google_search` | Clicks, seen, click rate and position; top searches; near page one; seen but not clicked |
| `check_page_in_google` | Whether one page is in Google: verdict, coverage, last crawl, the page Google chose (cached 24 hours) |

One prompt, `weekly_review` ("How did my sites do last week?"), uses last Monday to Sunday (`lastWeekRange`).

Tools only call `src/lib` functions (`loadReports`, `loadSearch`, `metricChanges`, the customer counts, `getLive`), so they share the dashboard's cache, the per-property limiter and the quota blocks. No tool takes a raw report or a free-form query.

## Limits

Per user, in memory (`limits.ts`), like the GA4 limiter:

| Limit | Value | Why |
| --- | --- | --- |
| Tool calls | 120 an hour | One busy assistant can't use a property's GA4 quota |
| New custom ranges | 20 an hour | Each one is a Google call; preset ranges come from the cache |
| Page-in-Google checks | 50 a day | Search Console allows 2,000 a day per site |

A limit answers in words: "Too many questions this hour. Try again in N minutes." (or, for ranges, "Use a preset range, or try again in N minutes"). Cloudflare's rate limit (Siamak's part) sits in front of all of it.

## Usage

`mcp_day` keeps one row per user per day with a call count, written after the response (`after()`). No inputs, answers or site names. The admin page shows accounts with an assistant connected, accounts that asked in the last 7 days, and calls in the last 7 days. The `cleanup` job deletes rows older than a year.

## Settings → AI assistants

`/settings/assistants`: the link with a copy button, short steps for Claude, ChatGPT, Claude Code, Codex and Cursor, and the connected assistants (name, connected on, Disconnect). The dashboard's top bar links there ("Use in Claude", from medium screens up).

## Test it locally

The full flow needs a signed-in account on a local database (how it was done in session 23 is in `docs/STORY.md`).

```bash
curl -i http://localhost:3000/mcp -X POST -H 'content-type: application/json' -d '{}'
```

That answers 401 with `resource_metadata`. Then either:

- **MCP Inspector:** `npx @modelcontextprotocol/inspector`, transport Streamable HTTP, URL `http://localhost:3000/mcp`. It runs discovery, registration, sign-in and consent, then lists the tools.
- **Claude Code:** `claude mcp add --transport http simpledash http://localhost:3000/mcp`, then `/mcp` in Claude Code to sign in.

Claude.ai and ChatGPT need the public address on port 443, so they can only be tried after a deploy. Claude's callback is `https://claude.ai/api/mcp/auth_callback`; ChatGPT needs `iss` in the redirect, which Better Auth sends.

Checked on Nov 28, 2026 on a throwaway local database: registration, signed-out sign-in, consent, the token exchange, `initialize`, the 10 tools listed as read-only, `list_sites`, the usage count, Disconnect (the same token gets 401 at once) and the ended trial. The GA4 tools weren't run against real Google (the test account had no Google connection).

## Deploy (Siamak)

- Nothing to set: the address comes from `APP_URL`, the keys are made on first use and stored encrypted in `jwks`.
- **Cloudflare:** a rate-limit rule for `/mcp` and `/api/auth/oauth2/*` like the one on `/api/`; no caching on `/mcp` and `/.well-known/*`; bot rules must let Claude in (it calls from `160.79.104.0/21`).
- After the deploy, add `https://simpledash.app/mcp` in Claude (Settings → Connectors → Add custom connector) and in ChatGPT, and ask a few questions.
