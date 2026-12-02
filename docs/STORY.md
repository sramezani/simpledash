# SimpleDash story

A dated log with one entry per session. **Newest entry first.**

It is written for future Claude sessions: read the latest entry before starting work. Ideas that fall outside the roadmap go here too (Working rule 5).

## 2026-12-02 · Session 25 · Landing: a new title, the AI section, and a demo with the whole dashboard

Siamak asked for a better landing title and subtitle, whether the AI part should say more and come before the demo, and for the AI heading to name both Google sources and not only Claude.

### Done

- `ask-assistant.tsx`: "Ask **Claude** about your Google Analytics and Search Console. One link." The name rolls through Claude, ChatGPT, Gemini, Perplexity and Cursor (`.ai-names` in `globals.css`, CSS only, one keyframe stop per name: change the list and the keyframes together). The paragraph names searches, clicks and positions; the drawing has "Which pages rank on Google but bring no signups?" (`page_report`, which joins both). The pill and step 2 list more assistants.
- FAQ answer: all seven assistants, and Search Console.
- SPEC section 32, DECISIONS, CHECKLIST.

- **Hero (Siamak's title):** "GA4 and Search Console, in plain words. / On one page, or just ask **Claude**", the name rolling (`rolling-assistant.tsx`, shared with the AI section). From `lg` the name ends the second line, which slides with `translate` (`.ai-center`) so it stays centred; below that the name has its own line. `brand.tagline` is the first line, so the footer and the social image changed too. New subtitle (`brand.description`); it no longer says "30 days free." (the button and the line under it do), so `plans.test.ts` checks `brand.summary` only.
- **Order:** the AI section moved to right after the demo (1,427 px down instead of 2,679 at 1440 px). The demo stays first: it's the proof, and the AI section is about 800 px tall.

- **Search results:** title "SimpleDash: Simple GA4 & Search Console Dashboard, or Ask AI" (60 characters, was "Simple GA4 Dashboard for All Your Sites"), a new `brand.summary`, the social image's small text, and the definition in `llms.txt` (which now lists all seven assistants), CONTENT-PLAN section 3, README and the FAQ.

- **Live demo (Siamak: "everything we have in the main demo"):** `/demo`, framed on the landing page and on its own, is now the real `DashboardView` on sample data with a new `demo` prop (no top bar, server-rendered chart). It gained Sales, chart notes, What changed, Actions with event panels, What brings customers, Google search with the weekly pick. New: `components/dashboard/sample-cards.tsx` (shared with the dev preview, which lost its copy) and `lib/ga4/sample/details.ts`. `StaticLineChart` takes `notes`; `SearchCard.settingsHref` can be null and `markDone` can be left out. `PublicView` and `getPublicView` lost their demo options; `lib/public-page/demo.ts` is gone.
- **What was wrong before:** the demo was set to `/p/meetline-me`, which is off, so production showed sample data under a banner that said "A real public stats page". Now it always says "Sample data".
- **The sample adds up:** Sales said 36 while What brings customers counted 38, landing pages counted more signups than there were, and Google search totals were 4 times their rows at some ranges. Signups and sales now split from the same totals (`sampleGoals`, `wholeShares`), with a test for 7 days, 30 days, 12 months and today.
- **Two small fixes on the real dashboard, seen in the demo:** "What changed" clipped five-digit numbers ("11,790 → 20,584" at 12 months), and its "vs …" text sat higher than the heading. The skip link has `target="_self"`, because the frame opens links in a new tab.
- `llms.txt`, README, SPEC sections 5, 11, 12 and 17, `docs/ui.md`, `docs/ga4.md`, `docs/public-page.md`, CONTENT-PLAN; three "live example" links now go to `/p/simpledash-app`.

### Not changed (Siamak's call)

- The Works with band still says "Claude and ChatGPT".

### Checks

- `npm run check` passes (75 files, 605 tests). Browser at 1440, 1280, 1024, 768 and 375 px: the H1 is two lines from 1024 px, its height doesn't change between names, the second line stays centred within 0.3 px for each name, and nothing scrolls sideways. Footer and social image seen with the new line.
- Not checked: reduced motion in the browser, Lighthouse. The local database wasn't running, so the demo frame and the footer numbers showed errors locally (not from this change).
- Demo: checked in the browser at 1440 and 375 px (frame, `/demo`, 7 days, 12 months and today, the event panel, the date menu inside the frame, the globe); nothing scrolls sideways and no Recharts or MapLibre file loads until the globe opens. `npm run check` passes (76 files, 610 tests), Prettier is clean and the production build passes (`/demo` is partly prerendered). Not checked: Lighthouse, a keyboard-only pass of the demo, and the frame on a real phone.
- The landing now names Gemini, Perplexity and Cursor; connecting `/mcp` for real in each app is still an open task in CHECKLIST.

### Learned

- A hidden Browser pane stops React's streamed reveals, so `innerText` is almost empty there: read `textContent`, or show the pane.
- CSS content (`before:content-[attr(data-name)]`) keeps rolling names out of the heading's text, so search engines read one sentence.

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

### Later the same day: the rest of the screenshots (Siamak: "do it")

- **13 more screenshots** in Siamak's Chrome, nothing saved in any account (every form closed with Cancel or Discard): `ga4-ai-assistant-channel`, `ga4-ai-channel-regex` (both new, on `ga4-ai-traffic`), `ga4-mark-key-event`, `ga4-create-event-signup`, `ga4-data-retention`, `ga4-internal-traffic-filter`, `ga4-unwanted-referrals` (tag ID blurred), `ga4-create-property`, `search-console-page-indexing`, `search-console-query-pages` (two crops joined), `search-console-position-filter`, `chatgpt-add-mcp-server`, `gemini-add-custom-app`. 31 of 45 slots are filled.
- **What had changed in Google's and the apps' screens, now fixed in 14 guides:**
  - GA4 marks key events with a **star** on Admin → Events (tabs Key events and Recent events); the Key events admin page and its "New key event" button are gone. Counting method: Events → Key events tab → ⋮ → Change counting method.
  - **Create event** is a new panel: name, a Mark as key event switch, and Create without code (stream, trigger event, "URL contains").
  - **Data retention** has separate Event data (2 or 14 months) and User data settings.
  - **Configure tag settings** opens the Google tag as a Tag Manager container inside GA4; unwanted referrals, internal traffic and cross-domain are under its Settings (Show more).
  - The AI channel regex must use **partially matches regex**: GA4's "matches regex" matches the whole source, so the old step would never match `chatgpt.com`. GA4's built-in **AI Assistant** channel is the 19th of 19 and doesn't show its rule.
  - Search Console's table takes **one filter per column**, so "positions 7.5 to 15.5" is now one Position smaller than 15.5 filter.
  - ChatGPT: Plugins → **Add** (not +) → Add custom MCP server, and the menu offers it on a Go plan. Gemini: **Customise → Connectors → + Custom** ("Connect to an MCP server"), which opened from the Netherlands.
- `checked: 2026-11-29` on 8 more guides (12 in all): `ga4-ai-traffic`, `ga4-key-events`, `track-signups-ga4`, `ga4-data-retention`, `ga4-unwanted-referrals-stripe`, `keywords-close-to-page-1`, `keyword-cannibalization`, `pages-not-indexed`. The rule for it is in DECISIONS.
- **Found in our own accounts (not changed, Siamak's call):** `accounts.google.com` is the biggest source in our GA4 (34 of 127 sessions, Nov 1 to 28): people returning from Google sign-in, so signups get credited to it. No unwanted referrals are listed (Stripe Checkout isn't either), no internal traffic rule exists and the Internal Traffic filter is on Testing, event data retention is 2 months, and `sign_up` isn't a key event (SimpleDash doesn't need it to be). `chatgpt.com` brought all 32 AI Assistant sessions.
- **Indexing:** 102 pages indexed and 30 not (Search Console, last updated Nov 23). The 5 "Crawled – currently not indexed" are fonts and icons; the 7 "Discovered – currently not indexed" are real pages Google hasn't crawled yet: `compare/simpledash-vs-google-analytics`, `compare/simpledash-vs-vercel-analytics`, `guides/add-google-analytics-to-shopify`, `guides/add-google-analytics-with-google-tag-manager`, `guides/check-ga4-is-working`, `guides/low-click-rate-pages`, `guides/track-purchases-ga4`.
- **Not done:** Claude in Chrome isn't allowed to open Claude's own Settings, so `claude-add-custom-connector` needs Siamak; Perplexity wasn't signed in; Cursor needs the live server; the consent screen needs a test Google account; there's no Tag Manager account; the nine site builders need accounts or projects there. Nothing was signed up for or created.
- Checks: `npm run check` passes (600 tests); all 14 changed guides return 200 in the dev server with their images and bylines.

### Learned (second round)

- Search Console's Performance URL takes `num_of_months=3`, `breakdown=query|page`, `metrics=CLICKS,IMPRESSIONS,POSITION` and `query=!<exact search>`, which saves clicks.
- Clicking a query row in Search Console filters the whole report to it: an easy misclick.
- The Tag Manager panel inside GA4 is an iframe, so `find` and `read_page` can't see into it; click by coordinates.

### Next

- Siamak: the 14 screenshots that need your accounts, and the four settings in our own GA4 (CHECKLIST).
- After the deploy: finish the assistant guides end to end and set `checked` on them.
- Siamak's call, still open: publish two or three pages a week instead of in batches.

### Later still: SimpleDash in Claude's connector directory

- Siamak asked to submit the connector at claude.ai/directory/manage/new/connector. Claude in Chrome can open that page (unlike Claude's Settings). Filled in, **not submitted**, in a tab that keeps the draft until it's closed:
  - **Source:** the SimpleDash connector Siamak had added, which Claude verified (18 tools, 6 prompts, OAuth), with one URL for everyone, sign-in always required and Dynamic Client Registration.
  - **Listing:** a one-liner, a description (1,347 of 2,000 characters), the Data & Analytics and Sales and marketing categories, author Sia (`https://x.com/siaramzee`), `/docs/ai-assistants`, `hello@simpledash.app` and `/privacy`.
  - **Test & launch:** three use cases with example prompts, the prerequisites, and Read only.
  - **Data handling:** "we proxy a partner's API with permission" (Google's APIs, with each user's read-only consent), no health data, no sponsored content.
  - **Compliance:** company SimpleDash and notes for reviewers. The seven policy boxes are Siamak's to tick.
- The form flagged every tool for a missing `annotations.title`, and one policy box says tool descriptions contain no instructions about model behaviour or other tools. Five of ours did ("Call this first…", "Start here…", "Read it before building a report", "Use it for questions…", "Use them to line up numbers…"), and the shared `site` input named `list_sites`. Fixed: `readOnlyTool(title)` in `kit.ts` sets the title and annotations for all 18 tools (replacing three `readOnly` copies), the descriptions only say what each tool returns, the advice moved to `MCP_INSTRUCTIONS`, the server version is 1.2.0, and `tool-metadata.test.ts` keeps it that way.
- `/docs/ai-assistants` and Settings → AI assistants now give ChatGPT's **Add** button and Gemini's **Customise → Connectors → + Custom**.
- Checks: `npm run check` passes (75 files, 605 tests); the Settings preview's ChatGPT and Gemini tabs show the new steps.
- **Submitted for review** after Siamak deployed `1cd09b8` (live after about 4 minutes) and reconnected SimpleDash in Claude's settings. The form still showed the old tool texts (18 missing titles, "Call this first…") even after picking the connector again, so it reads Claude's own saved copy of the tool list, not the live server; the reviewer notes say version 1.2.0 has the titles and new descriptions. All seven policy boxes were ticked on Siamak's instruction (the first was already ticked). Claude answered "Server submitted for review"; review can take a few weeks and goes to the contact email.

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