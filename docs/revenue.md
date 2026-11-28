# Sales, what brings customers and what changed

How the code counts sales and signups, shows what brings customers, and explains What changed. The plan is in `docs/SPEC.md` sections 11.2, 11.9, 28.3 and 31.

**Revenue from Stripe was removed on Nov 28, 2026** (Siamak's call): the pasted restricted key, the daily totals (`revenue_source`, `revenue_day`, dropped by migration 0009), the Revenue and New customers tiles, the chart's revenue bars and the `revenue-sync` job. Sales now come from GA4 only. The old pages `/docs/revenue` and `/guides/stripe-restricted-key` move with a permanent redirect (`src/config/redirects.ts`).

**The rule:** exact numbers only. A sale is a GA4 event count or a page's views; revenue per source is GA4's own purchase value. Nothing is multiplied, matched by time or estimated.

## Files

| File | What it does | Tested |
| --- | --- | --- |
| `src/components/cards/goal-picker.tsx` | "What counts as a signup" and "What counts as a sale": one picker over every recent GA4 event (`EventChoices`), plus "Views of a page" for sales | |
| `src/components/shared/event-choices.tsx` | The event list with search, suggestions first, key events marked, and a typed name for events with no recent hits | |
| `src/lib/ga4/picker.ts` | `loadPickerEvents`: the last 30 days' events for the pickers, from the cached events report | |
| `src/config/events.ts` | Plain names, `suggestedFor` (signup- and sale-looking names), `pickedEvent` (reads and checks the form) | yes |
| `src/app/actions/site.ts` | `chooseSignupEvent` | |
| `src/app/actions/sales.ts` | `chooseSaleAction`: none, an event, or a page path | |
| `src/lib/ga4/derive.ts` | The Signups and Sales tiles' numbers, from the events report (and `sale_page_total` for a page) | yes |
| `src/lib/ga4/payment-pages.ts` | Payment pages that show up as a source | yes |
| `src/components/cards/sales-card.tsx` | What brings customers | |
| `src/lib/customers/counts.ts`, `highlights.ts` | First and last visit counts and paths; the highlight lines | yes |
| `src/lib/changes/breakdown.ts` | What changed: the headline, the moves, their pages, the Google search detail | yes |
| `src/components/cards/what-changed-card.tsx` | What changed | |

## Signups and sales

- **What counts as a signup** (`site.signup_event`): any GA4 event, key event or not. **What counts as a sale** (`site.sale_event` or `site.sale_page`): an event, views of a page path (a thank-you page), or nothing.
- **Where they're chosen:** the Signups and Sales tiles in the dashboard's overview (a "Change" panel), the "Use as signup" and "Use as sale" buttons in an event's detail view, and Settings → site → **Signups and sales**.
- **The picker** lists every event of the last 30 days with its plain name, the GA4 name, the count and a star for key events. Names that look like a signup or sale come first, marked "Suggested from its name". An event that hasn't happened lately can be typed by hand.
- **The server checks** the name against GA4's format (`EVENT_NAME` in `src/config/events.ts`) and the page path's shape. It no longer requires a key event. Property IDs never come from the browser (`requireSite`).
- **The numbers:** Signups = `eventCount` of the chosen event from the events report. Sales = `eventCount` of the sale event, or `screenPageViews` of the thank-you page from `sale_page_total` (an exact match on `pagePath`, both periods). Both are compared with the period before.
- **The Sales tile** sits where Revenue was. Until a sale is chosen it is a dashed "Choose your sale".

## What brings customers

- **Last visit** (GA4's session source, which already skips direct visits when an earlier source is known): `goals_sources` / `goals_landing` (event counts by source and landing page), `sale_page_sources` / `sale_page_landing` (thank-you page views), `purchase_sources` / `purchase_landing` (GA4's `purchaseRevenue`).
- **First visit** (GA4's first user source): `first_goals`, `first_sale_page`, `first_purchase`.
- **Paths and days:** `goal_paths` / `sale_page_paths` (first source × session source) and `goal_days` / `sale_page_days` (first-visit day × day, grouped into same day, 1–7, 8–30 and over 30 days when the rows arrive).
- **Loading:** `SalesLoader` makes three `loadReports` calls (last visit, first visit, paths and days), so one refusal from GA4 never hides the rest.
- **The card:**
  - A Signups | Sales switch (CSS radios; Sales first) and the legend.
  - Up to two highlight lines, and the time from first visit.
  - Tabs: By source (First and Last; Details adds revenue by first and last visit), Paths, and Landing pages (the metric and visitors; Details adds revenue).
  - Revenue only when GA4 has purchase values; otherwise the card says so and links our guide.

## What changed

- **Reports:** `change_paths` (visitors per source and landing page, both periods), `change_goals` (signup and sale events per source and landing page), and `change_sale_page`. Visitors' totals and sources come from `totals` and `sources`; the signups total from the events report (`actions`).
- **Loading:** `ChangesLoader` streams the card under the overview. With Search Console on, it also matches Google's landing pages to Search Console's What changed pages (one load per request, shared with the search card).
- **The card:** a headline, up to 3 moves (3 visitors or 2 events at least), each opening onto up to 3 pages that moved the same way and, for Google, the searches; "See all changes" for every source. `metricChanges(…, { goals })` adds Signups and Sales; the dashboard and the assistants' `what_changed` tool ask for them, the Monday email doesn't.

## The payment-page warning (dashboard only)

When `checkout.stripe.com` or another payment page (`paymentReferrers`: Stripe, PayPal, Paddle, Lemon Squeezy, Polar) has visitors in Sources, the card opens with a warning: GA4 gives those sales to the payment page; add it to Admin → Data streams → Configure tag settings → **List unwanted referrals**. Public pages never show it.

## Previews

`/ui-kit/dashboard?state=pro` (Signups and Sales tiles, the sales card and the warning on sample data); `/ui-kit/settings?state=pro&page=site` (Signups and sales in a site's settings).
