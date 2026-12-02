# GA4 data layer

How SimpleDash reads Google Analytics. The plan is in `docs/SPEC.md` sections 7, 8 and 10; this file says how the code does it.

**Rule:** only `src/lib/ga4/` talks to Google Analytics. Pages, the email and jobs call its functions. No other code imports the Google clients.

## Files

| File | What it does | Tested |
| --- | --- | --- |
| `ranges.ts` | Date ranges per time zone: 7 days, 30 days, 12 months, the previous period, chart detail, series keys, "not enough history" | yes |
| `reports.ts` | Every report: how each request is built and how each response becomes a small payload | yes |
| `labels.ts` | GA4 values in plain words: `(direct)` → Direct, channels, devices, source → icon domain | yes |
| `ai-sources.ts` | The AI assistant list and names, and its version (part of the cache key) | yes |
| `errors.ts` | Google's errors in our words, retry rules, when a quota block ends | yes |
| `limiter.ts` | Per property: at most 5 requests at once, the server-error breaker, low-quota memory | yes |
| `cache.ts` | Cache logic: fresh, stale or missing; background refresh with a lease; error effects | yes, with fakes |
| `data.ts` | The cache wired to Postgres, GA4 and `after()`: `loadReports()` and `warm()` | |
| `clients.ts` | Creates the Google clients per request (REST transport) inside `withGoogleToken`, so a 401 runs once more with a new token; batches, one retry, timeouts | |
| `properties.ts` | Lists properties, picks one automatically, connects and switches | |
| `property-choice.ts` | Pure helpers for the choice: busiest property, host name, timestamps | yes |
| `derive.ts` | The overview's numbers from cached reports: % change, Avg. time, Signups, Sales | yes |
| `event-rows.ts` | The Actions card's groups and rows from the events report: plain names, people and their share, pairs ("44 started a form, 12 sent one"), the picker's list | yes |
| `event-detail.ts` | One event's detail from the four detail reports | |
| `picker.ts` | `loadPickerEvents`: the last 30 days' events for the signup and sale pickers | |
| `sample/sample.ts` | Sample data shaped like a small SaaS site, for the live demo and the "no GA4" state. Every card's signups and sales add up to the numbers | yes |
| `sample/details.ts` | The sample's event panels and chart notes | yes |
| `live.ts`, `realtime.ts`, `geo/` | Live data for the live count and view: parsing (tested), fetching with a 20-second cache, places to coordinates (tested) | partly |

## Reading reports

```ts
const result = await loadReports(site, "7d", ["totals", "sources"]);
result.reports.totals.data   // the payload, or null
result.reports.totals.fresh  // false when it's being refreshed
result.refreshing            // a background refresh started: reload the data once, ~4 s later
result.problem               // "revoked" | "no_access" | "quota" | "unavailable" | "bad_request" | null
result.quotaUntil            // when a quota block ends
```

What happens inside (`getReports` in `cache.ts`):

1. Work out the window for the range in the site's time zone (`rangeWindow`).
2. Read the cache rows. The key is property, report, range and `params_hash` (`events=v2` for the events report, the event name for the detail reports, the page for `sale_page_total`, the AI list version for the AI reports). `loadReports(…, { params })` passes those values; a background refresh keeps them.
3. A row is **fresh** when its window matches today's window and it was fetched within 30 minutes for a range that ends today (every preset but Yesterday; 1 hour on public pages), 3 hours for Yesterday (12 hours on public pages), or 24 hours for a custom range that ended before yesterday.
4. **Missing** rows are fetched right away. **Stale** rows are shown at once, and a refresh is scheduled with `after()`. It takes a 30-second lease, so only one refresh runs at a time.
5. Sites that can't be fetched (access ended, lost access, quota block, breaker open) are never sent to Google; their cached rows are still shown.

Reports go to Google in `batchRunReports` calls of up to 5. Every request asks for `returnPropertyQuota`; when less than 10% of the hourly tokens are left, background refreshes stop until the hour turns.

## Events

Since Nov 28, 2026 SimpleDash reads every event, not only key events (`docs/SPEC.md` section 11.9).

- **The events report** (still named `actions` in the code, in `REPORTS`, so `warm-cache` keeps it fresh): `eventName` × `isKeyEvent`, with `eventCount` and `activeUsers`, both periods, up to 500 rows, no filter. The payload is `{ current, previous, people, keyEvents, complete }`. Its cache key is `events=v2`, so it no longer changes with the chosen signup event, and the Signups and Sales tiles, What changed, the email, CSV, public pages and the assistants all read the same row.
- **Plain names** come from `src/config/events.ts`: Google's automatic, Enhanced Measurement and recommended events with a plain label, an icon, a group, an optional pair and Google's own description. Any other name is sentence-cased ("trial_started" → "Trial started") and called "Your own event".
- **The detail reports**, fetched only when someone opens an event (`GET /api/events?site=&range=&event=`, signed in, own site, 402 when the trial has ended), each cached under `event=<name>`:
  - `event_days`: the event per day (or hour)
  - `event_pages`: top `pagePath` for the event
  - `event_sources`: top `sessionSource` for the event
  - `event_extra`: one more breakdown when GA4 has a dimension for that event: `click` → `linkDomain`, `file_download` → `fileName`, `view_search_results` → `searchTerm`, `video_*` → `videoTitle`, `sign_up` / `login` → `method`. Forms have none (GA4's Data API has no form dimensions).
- **`sale_page_total`**: `screenPageViews` of the thank-you page, both periods, for Sales from a page.
- **Public pages** get only the chosen signup and sale counts (`publicActions`), and the public live view only those two events (`publicLiveEvents`). Other event names never leave the signed-in pages.

## Errors

| Google says | Code | Effect | User sees |
| --- | --- | --- | --- |
| 429, `RESOURCE_EXHAUSTED` | 8 | `site.quota_blocked_until` = next hour, or Pacific midnight for the daily quota | Quota banner with the time it clears |
| `invalid_grant` from Google's token server | | Every site of the user: `status = needs_reconnect` | "Google access ended" banner, numbers greyed |
| 401, `UNAUTHENTICATED` from the API | 16 | Asked once more with a new token (`withGoogleToken`); a second 401 is logged as unavailable | Nothing, or "isn't answering" with nothing cached |
| 403, `PERMISSION_DENIED` (not a disabled API) | 7 | `status = no_access` | "You no longer have access" banner with the switcher |
| 403 because our API is disabled | 7 | Logged as an error | "Google Analytics isn't answering" |
| 500, 503, timeout | 13, 14, 4 | One retry after about 1 s; counted for the breaker (5 an hour) | Cached numbers, or "isn't answering" |

How states clear on their own:

- `needs_reconnect` → `ok` when Better Auth stores new Google tokens (sign-in or a successful refresh), through a database hook in `src/lib/auth/auth.ts`.
- `no_access` → `ok` when the dashboard sees the property in the user's list again.
- A quota block simply ends at its time.

## Several sites (Sprint 5)

A user's sites are `site` rows; `added_at` set means the site is in their list and `is_active` marks the one the dashboard opens with (the one opened last). `src/lib/sites/` holds the rules:

- `access.ts` (pure, tested): the list in the order added (`siteList`; every listed site opens, with no limit on any plan since Oct 15, 2026), the site a page shows (`chooseSite`: the one in `?site=`, or the active one; an unlisted or unknown ID gives null), and `siteProblem` (the warning line under a site in the menu).
- `menu.ts` (pure, tested): the site menu's rows, from Google's live list and the user's sites (`siteMenuGroups`, grouped by account, own sites linked by property), and its search (`filterSiteMenu`).
- `sites.ts`: `getSiteContext(userId, requested)` (plan, list and the site to show, once per request), `markSiteOpened` (the dashboard calls it after the response), `removeSite`.
- `requireSite(siteId)` (`src/lib/auth/session.ts`) uses them: every action and route handler that takes a site ID checks it is the user's own and listed.
- Opening a site from the site menu (`openSite` in `src/app/actions/site.ts`) goes through `addProperty`, which checks the property is in the user's own Google list, then `connectProperty(userId, propertyId)` in `properties.ts`: the site joins the list and becomes active, under a per-user advisory lock so two quick clicks can't leave two active sites. The first site (`chooseFirstSite`) uses `connectProperty` the same way.

## Property choice

`chooseFirstSite(userId)` runs on the first dashboard visit when the user has no site:

1. `listAccountSummaries` (page size 200, every page), keeping ordinary properties.
2. None: sample data and the "No GA4 property" banner. The answer is remembered for 5 minutes per user, so a refresh doesn't ask Google again straight away.
3. One: use it. More: `activeUsers` for the last 7 days for the first 20, 5 at a time, 5 s each; the busiest wins, ties go to the first.
4. `getProperty` and `listDataStreams` give the time zone, creation date, currency, service level and the web stream's host name ("Showing: mysite.com").
5. The site is saved as the user's one active site (a partial unique index allows only one).

The site menu (`SiteSwitcher`) lists every property from `listAccountSummaries` through the `listMyProperties` action, and `openSite` checks the property against the user's own live list before opening it. Opening an old site again keeps its notes, signup event and settings.

## Jobs

| Job | Code | What it does |
| --- | --- | --- |
| `warm-cache` | `src/lib/jobs/warm-cache.ts` | Hourly: for `ok`, unblocked sites in a list whose dashboard was opened in the last 24 hours (`site.last_viewed_at`, stamped at most hourly when a dashboard opens), fetch stale or missing 7-day reports, 3 sites at a time. Sites nobody opens aren't refreshed (Sprint 5: GA4 calls grow with sites) |
| `cleanup` | `src/lib/jobs/cleanup.ts` | Daily: report caches not fetched for 7 days, expired sessions and sign-in leftovers |

They run through `POST /api/internal/jobs/<job>` with `Authorization: Bearer <CRON_SECRET>`. Cron on the server calls them with `simpledash job <job>`, which runs `node scripts/run-job.mjs <job>` in the app container (see `docs/deploy.md` step 8).

## Checked in Sprint 1

- **REST transport works:** `new BetaAnalyticsDataClient({ authClient, fallback: true })`. Errors arrive as `GoogleError` with a gRPC `code` and an `httpStatusCode`.
- Async paging methods warn that `autoPaginate` is ignored, so the code pages by hand with `autoPaginate: false` and `nextPageToken`.
- Over REST, enums can arrive as names or numbers and timestamps as `{ seconds }` or ISO strings. `enumIs()` and `toDate()` accept both.

## Live data (the globe)

`src/lib/ga4/realtime.ts` keeps live answers in memory for 20 seconds per property (`LIVE_TTL`), shared by everyone watching the dashboard or the public page (docs/SPEC.md section 11.10):

- `getLiveCount()`: one Realtime call (the total), for the live count, the last number of the overview. The dashboard renders it on the server first; `/api/live?site=` serves the button's poll, every 20 seconds while the tab is visible. A fresh full answer answers it too. Its third argument is the oldest answer it accepts: 20 seconds, or 5 (`LIVE_EARLY`) for the dashboard's one early ask (`&fresh=1`) 5 seconds after the page opens, so an owner who just opened their site sees themselves.
- `getLive()`: six Realtime calls (total, places by country and city, pages by title, devices, visitors per minute, event counts), only while the live view is open (`/api/live?site=&view=full`).
- `parseLiveCount()` and `parseLive()` (`live.ts`, tested) turn rows into `{ total, minutes }` and `{ total, minutes, places, pages, devices, perMinute, events }`. Realtime covers 30 minutes, or 60 on GA4 360.
- Places become coordinates with `locate()` (`geo/locate.ts`, tested): the city first (accents ignored, a few English names such as Cologne), otherwise the country's population-weighted centre. The table `geo/places.json` is built from GeoNames (CC BY 4.0) by `node scripts/build-places.mjs`.
- Live pages show page titles, and there's no traffic source: the Realtime API has neither.

## Chart notes

Notes live in `chart_note` (one row per note: site, day, up to 80 characters) and are never sent to GA4 or shown on public pages. `src/lib/notes/` reads and writes them, scoped to the site; the server actions in `src/app/actions/notes.ts` check the user's own active site first. On the 12-month chart a note sits on its month.

## CSV

`/api/csv/<card>?range=7d|30d|12m` (signed in, own site only) builds the file from the same cached reports (`src/lib/csv-cards.ts`), so there are no extra GA4 calls unless a report is missing. `src/lib/csv.ts` quotes by RFC 4180 and puts a `'` before cells that start like a spreadsheet formula. File name: `simpledash-<domain>-<card>-<start>-<end>.csv`.

## Dev preview

`/ui-kit/dashboard` (development only) shows the real dashboard on sample data in every state: `?state=no-property`, `revoked`, `quota`, `no-data`, and so on. Use it to check layouts without signing in.
