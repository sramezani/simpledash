# SimpleDash story

A dated log with one entry per session. **Newest entry first.**

It is written for future Claude sessions: read the latest entry before starting work. Ideas that fall outside the roadmap go here too (Working rule 5).

## 2026-11-29 · Session 24 · Content audit: are we at risk of an "AI content" drop?

Siamak shared X posts from founders whose AI-written pages lost almost all Google impressions within weeks, and asked whether our content could go the same way. Read-only audit; nothing in `content/` or `src/` was changed.

### Found

- **Our numbers (Search Console, through SimpleDash's own MCP tools):** impressions per week 18 (Oct 30 to Nov 5), 347, 1,615, then 905 (Nov 20 to 26). Daily impressions were 250 to 290 on Nov 15 to 18 and 105 to 170 from Nov 19, while the average position improved (from about 48 to 32 to 45). That's a step down, not the drop to almost zero in the posts. 30 days: 7 clicks (mostly searches for "simpledash"), 2,886 impressions, 0.2% click rate, average position 46.
- **Indexing:** the six pages checked are all "Submitted and indexed", including the most template-like ones (`add-google-analytics-to-wix`, `-squarespace`, `simpledash-vs-umami`).
- **Not copies:** across all 120 pages, the closest two pages share 12% of their 5-word phrases (`connect-google-analytics-to-chatgpt` and `connect-google-search-console-to-chatgpt`); only 6 sentences appear on 3 or more pages.
- **Weak spots:** 68 of 70 guides show no screenshot (2 of 27 slots filled; an empty `ImageSlot` renders nothing in production). No page has the "Checked on" date that section 4.4 of `docs/CONTENT-PLAN.md` promises (only `updated`), and the JSON-LD author is the organization, with no person named. Pages went out in batches: 53 dated Oct 16, 16 on Nov 8, 28 on Nov 28 and 29. The shortest guides are 139 to 240 words (Wix, HTML, Squarespace, Ghost, Carrd).
- **The 12 new AI assistant guides (staged, not live yet):** their steps in Claude, ChatGPT, Gemini, Perplexity and Cursor come from those apps' help pages ("read Nov 28, 2026"), and session 23 says the `/mcp` connection hasn't been tried in Claude.ai or ChatGPT. That goes against rule 3 in section 4.4 ("no step we haven't done ourselves").
- Web search didn't work in this session, so whether Google released an update around Nov 19 is unchecked.

### Done (Siamak's ask: fixes 2 and 3; everything gets published together)

- **Screenshots from our own accounts** on the four guides that get impressions, taken in Siamak's Chrome with Claude in Chrome (zoom with `save_to_disk`, cropped so no account name, photo or other property shows) and saved as WebP at quality 90 with sharp: `search-console-performance`, `search-console-add-property`, `ga4-dashboard-add-chart`, `ga4-traffic-acquisition`. `npm run content:images` now lists 18 of 43 slots filled.
- **Steps redone while taking them, and corrected:**
  - `add-site-to-search-console`: Add property now opens "Select a property type" with **Add a website** first (plus Instagram, TikTok, X and YouTube), then the Domain / URL prefix window.
  - `ga4-built-in-dashboard`: cards come from an **Add chart** menu (Scorecard, Table, Line, Bar, Doughnut, Funnel) and are set up in a **Chart Editor** panel, not dragged in; the card names now match GA4's. Save and Publish weren't pressed (nothing was saved in our GA4).
  - `ga4-too-complicated`: our property's reports menu is grouped by **Business objectives** (Traffic acquisition and Landing page under Generate leads, Events under View user engagement and retention), now explained under the table.
  - `google-analytics-vs-search-console`: the Performance report screenshot at the top. The steps for linking GA4 and Search Console weren't redone (ours aren't linked).
- **Byline:** `checked` (optional date) in the frontmatter schema; `src/lib/content/byline.ts` (tested) gives "By Sia · Checked on 29 Nov 2026", or "Updated" without it, under every page's description and in every Markdown copy; `<meta name="author">`; the JSON-LD author is Sia as a `Person` (`maker()`, also the app's `creator`). A content test fails on a checked date in the future. Only the four pages above have `checked`.
- SPEC section 30, DECISIONS (two lines), CONTENT-PLAN section 4.4 rule 3, CHECKLIST (new section).

### Checks

- `npm run check` passes: 74 test files, 600 tests.
- Browser (dev server): the four guides show their screenshot and "Checked on 29 Nov 2026"; `/glossary/not-set` and `/docs/plans` show "Updated"; the Markdown copy has the byline; the JSON-LD author is the Person. At 375 px nothing scrolls sideways; Tab reaches the "Sia" link with a visible outline. The console's only errors are the local database being unreachable (footer numbers, a public page), not these pages.
- **Not checked:** `npm run build` and Lighthouse.

### Learned

- Claude in Chrome's `zoom` with `save_to_disk` saves the crop at about 1.4 to 1.6 times its CSS size (about 1,500 px wide for a full-width crop): right for `ImageSlot`. With `scale` below 1 it saves the small image, so leave it at 1. Moving the pointer off the crop first (`hover` at a corner) keeps the cursor out.
- `screencapture` from the shell fails here ("could not create image from display").
- GA4 itself now has an "AI Assistant" default channel (seen in our Traffic acquisition report). `/guides/ga4-ai-traffic` may need a look.

### Next

- Redo the other pages' steps, fill their screenshots (25 left) and set `checked` on each.
- Siamak's call, still open: test the 12 new assistant guides in each app before they go live, and publish two or three pages a week instead of in batches.

## 2026-11-28 · Session 23 · No Stripe revenue, one plan with a trial, real events, SimpleDash in AI assistants

Plan approved by Siamak: `/Users/slangroudi/.claude/plans/1-i-want-to-merry-trinket-of-fd8234ac-5fa8-4f1e-93b0-a0811e564d94.md` (four phases, one after another). Siamak's answers: the trial needs no card and starts at sign-up; when it ends unpaid everything pauses but nothing is deleted (dashboard, Monday email, assistants, public pages); nobody pays today, so existing accounts get 30 days from the migration; the events card is a grouped list; Sales takes Revenue's spot in the top numbers. The session ran over two usage limits; all four phases are done. Nothing is committed: Siamak handles git.

### Done

- **Phase 1, Stripe revenue removed** (SimpleDash's own billing stays): `src/lib/revenue/*`, `jobs/revenue-sync.ts`, `revenue-settings.tsx`, `revenue-metrics.tsx` and `actions/revenue.ts` deleted; the sale action moved to `src/app/actions/sales.ts`. Dashboard, chart, cards config, jobs route, crontab, settings, privacy, terms, FAQ, works-with, llms.txt and the previews cleaned. `/docs/revenue` → `/docs/what-brings-customers` and `/guides/stripe-restricted-key` → `/guides/track-purchases-ga4` are permanent redirects (and their `.md` copies), from the new `src/config/redirects.ts` (tested). Useful guides (`stripe-mrr`, `traffic-to-revenue` and others) keep their addresses with the SimpleDash parts rewritten.
- **Phase 2, one plan, $4.90 / $49, 30-day trial:** one `plan` and `TRIAL_DAYS` in `plans.ts`; `access()` (paid, trial, ended) is the only gate; `ADMIN_EMAILS` always have access. Every Free/Pro limit and upsell is gone. Ended shows `TrialEnded`, answers 402 from live, CSV and event detail, pauses public pages, and skips the email and warm-cache. A `TrialChip` in the top bars. Trial emails (3 days before, on the day) hourly at :10, and a one-off `plan-change-email`. Checkout keeps the free days (`trial_end`) when 48 hours or more are left. Migration `0009_trial_one_plan.sql`. Pricing, hero, footer, FAQ, sign-in, terms ("Free trial" clause), structured data, admin and every content page updated; `<TrialDays />` replaces `<FreeDays />`.
- **Phase 3, events:** the events report reads every event (eventName × isKeyEvent, count and people, both periods, 500 rows, key `events=v2`); `src/config/events.ts` holds Google's events in plain words with Google's descriptions. The Actions card is a grouped list (your goals, key events, what people did, your own events, automatic events behind a button) with people, share, change and "none this period". A row opens a detail dialog (`/api/events`: days, pages, sources, one extra breakdown, pair facts, "Use as signup / sale"). One picker (`EventChoices`, `GoalPicker`) for signups and sales lists every recent event with search and suggestions, on the dashboard and in Settings → site → Signups and sales; the server accepts any valid GA4 name. A Sales tile in the overview. Public pages and the public live view only get the signup and sale counts.
- **Phase 4, SimpleDash in Claude, ChatGPT and others:** Better Auth 1.7.28 with `jwt`, `@better-auth/mcp` and `@better-auth/cimd` (client metadata documents and open registration, scope `mcp:read`); discovery routes; `/signin` carries the signed OAuth query through Google; a `/connect` consent page. `/mcp` (`@modelcontextprotocol/server` 2.4.0, stateless) with 10 read-only tools and a `weekly_review` prompt, a consent check so Disconnect works at once, per-user limits and a daily call count (`mcp_day`). Settings → AI assistants (link, steps per app, connected assistants, Disconnect), a "Use in Claude" link in the top bar, a landing section, FAQ, llms.txt, `content/docs/ai-assistants.mdx` and three guides. Migration `0010_ai_assistants.sql`.
- **Docs:** SPEC (a session 23 note, sections 11.2, 11.9, 16, 20, 28.3 and a new 32), DECISIONS (old Free/Pro, trial and revenue lines struck, 28 new lines including one per new package), CHECKLIST (a new section), README, CLAUDE.md (intro, stack, the MCP convention, principle 3's list), `billing.md`, `revenue.md` (now sales, what brings customers and what changed), `ga4.md` (events), `auth.md` (AI assistants), the new `mcp.md`, `deploy.md` (jobs, the one non-additive migration), CONTENT-PLAN. The 12 docs screenshots of SimpleDash retaken (`npm run content:screenshots`; its picker step now clicks the new radio list).
- **Later the same day, the MCP made more powerful** (Siamak's ask, after comparing with Google's GA4 MCP, mcp-gsc and mcpsearchconsole.com, which sells Search Console alone): `explore_analytics` and `explore_search` build any GA4 or Search Console report from a plain-named menu (`src/lib/mcp/fields.ts`, `list_fields`), with filters, sort and compare; `site: "all"`; `search_opportunities` (close to page one, low click rate for the position, competing pages, movers, pages losing clicks over four 28-day blocks); `pages_in_google` (up to 20 pages, the most viewed by default); `list_sitemaps`; `page_report`, which joins Search Console pages with GA4's Google-search visits, signups, sales and revenue by path (what no other server does); `list_notes`; prompts `weekly_seo_report`, `seo_quick_wins`, `index_audit`, `launch_day`, `monthly_update`. Answers are cached in `report_cache` (range `mcp`) through one runner (`src/lib/mcp/explore.ts`). Limits are now 300 calls and 120 fresh Google questions an hour. Spec section 32.1. Not run against real Google yet.
- A leftover `pro` option in `metricChanges` is now `goals` (signups and sales on or off; the Monday email leaves them out).

- **Nov 29, guides for every assistant** (Siamak's ask): the apps' own docs show that Claude, ChatGPT (Business, Enterprise, Edu and Pro, web only), Gemini (US, 18+, personal accounts) and Gemini CLI, Perplexity, Cursor, Claude Code and Codex can add a hosted MCP server with sign-in; Grok's documents only cover its API with a fixed key, and Meta's Muse has no custom connectors, so they get a note instead of a page. Google autocomplete put "connect google search console to claude" first. New guides: `connect-google-search-console-to-claude`, `connect-google-search-console-to-chatgpt`, `connect-google-analytics-to-gemini`, `connect-google-analytics-to-perplexity`, `connect-google-analytics-to-cursor`, `google-analytics-claude-code`, `google-search-console-mcp-server`, `seo-audit-with-claude`, `google-analytics-prompts`, `keyword-cannibalization`, `pages-not-indexed`, `pages-that-bring-signups-from-google`, in a new "AI assistants" menu section and hub. Five SEO guides got an "Ask your AI assistant" part. The ChatGPT pages now say which plans allow custom servers. Perplexity needed the sign-in document at the root `/.well-known/oauth-authorization-server`, now served. The Settings screenshot showed `ViewToggle` only handled 5 tabs (extra panels all showed): now 8. A how-it-works drawing was made with headless Chrome from an HTML file in the scratchpad.

### Checks

- `npm run check` passes: typecheck, lint, 70 test files and 574 tests. `npm run build` passes (368 pages; `/mcp`, `/connect`, `/settings/assistants`, `/api/events` and the discovery routes are built).
- **Browser, at 1440 and 375 px:** dashboard previews (trial chip, Sales tile, Actions card, detail dialog, picker), the trial-ended screen, pricing monthly and yearly (`RollingPrice` "$ 49" gap fixed), Settings → AI assistants, the landing section, and the old addresses returning 301.
- **Signed in, on a throwaway local database:** Homebrew Postgres 17 in the session's scratchpad on 127.0.0.1:54329 (it needs `LC_ALL=en_US.UTF-8`), all 11 migrations applied, the dev server on port 3200 with `DATABASE_URL` and `APP_URL` pointing at it, and a seeded session cookie. The whole assistant flow ran: registration (201), signed-out authorize → `/signin` → `/connect`, Allow → a code with `state` and `iss`, the token exchange, `initialize`, 10 tools listed as read-only, `list_sites`, the usage count, Disconnect (the same token got 401 at once), and an ended trial (tools answer with the message; the dashboard shows Subscribe). The database is stopped and the extra launch entry removed.
- **Not checked:** the GA4 tools against real Google (the test account had no Google connection), Stripe test mode with the new prices and `trial_end`, Lighthouse (not installed here), Claude.ai and ChatGPT (they need the public address).

### Learned

- drizzle-kit resolves the `@/` alias in `schema.ts`, so `TRIAL_DAYS` can set a column default; `ADD COLUMN … DEFAULT now() + interval` gives every existing row the same value.
- Better Auth answers JSON `{ redirect, url }` instead of a 302 when the request says `sec-fetch-mode: cors` (Node's fetch does). Browsers and curl get the 302.
- Better Auth's OAuth endpoints answer 404 here until they're in `PUBLIC_AUTH_PATHS` (`src/lib/auth/routes.ts`).
- The signed `oauth_query` repeats keys; a page that rebuilds it must `append`, not `set`, or the signature fails.
- Signed access tokens can't be revoked, hence the consent check on every `/mcp` request.
- `RollingPrice` needs the grow animation for characters only one side has ("4.90" ⇄ "49"), or a gap stays.

### For Siamak

- **Stripe:** create the $4.90 monthly and $49 yearly prices (tax included) in live mode, put their IDs in `STRIPE_PRICE_MONTHLY` and `STRIPE_PRICE_YEARLY` on the server, and add them to the Customer Portal's plan switching. Check the admin page for any subscription on an old price.
- **Migrations:** run 0009 and 0010 locally (`npm run db:migrate`); production runs them on deploy. 0009 drops the two revenue tables, so a rollback past this deploy would break the old version's revenue parts: fix forward.
- **After the deploy:** `sudo simpledash job plan-change-email` once; then add `https://simpledash.app/mcp` in Claude (Settings → Connectors → Add custom connector) and in ChatGPT and ask a few questions.
- **Cloudflare:** a WAF custom rule "AI assistants" that skips the managed rules for `/mcp`, `/.well-known/*`, `/api/auth/oauth2/*` and `/api/auth/jwks` (by path, so every assistant works from any address), Bot Fight Mode off and Block AI bots set to "Do not block". No rate limit on `/mcp` per IP (assistants share addresses; the app limits each user), and no cache rule needed (`docs/mcp.md`).