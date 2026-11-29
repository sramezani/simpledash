# Screenshots for docs and guides

Every screenshot slot in `content/`, made by `npm run content:images` (don't edit by hand).
A page shows its screenshot as soon as the file exists; until then the slot renders nothing in production and a dashed box with these instructions in development (docs/SPEC.md section 30).

**How to add one:**

1. Capture what the slot asks for, at desktop width unless it says otherwise. Use a test account or blur emails, names, IDs and anything private.
2. Save it as **WebP** (or PNG) about 1600 pixels wide, cropped to the part the page talks about, named exactly as the slot: `public/content/<id>.webp` (or `.png`). A Mac screenshot at its normal size is right: pages show images at half their pixel width, never wider than the text.
3. Run `npm run content:images` to tick it off here.

Screens of SimpleDash itself (the ones whose instructions start with "From /ui-kit") are retaken in one go from the dev previews: start `npm run dev`, then run `npm run content:screenshots` (or `npm run content:screenshots -- <id>` for one). Do it whenever one of those screens changes.

**31 of 45 added.**

## Ask Claude, ChatGPT or Gemini about your numbers

Page: `/docs/ai-assistants`

- [x] `ai-assistants-settings` → `public/content/ai-assistants-settings.webp`
  - **Shows:** SimpleDash's Settings → AI assistants page with the link to copy and the steps for each assistant
  - **Capture:** Taken by npm run content:screenshots from /ui-kit/settings?state=pro&page=assistants.

## The SimpleDash dashboard, card by card

Page: `/docs/dashboard`

- [x] `live-view` → `public/content/live-view.webp`
  - **Shows:** The live view: a globe on a night sky with drawn faces over New York, Europe and San Francisco, and a panel with 9 visitors in the last 30 minutes, visitors per minute and the places they're in
  - **Capture:** From /ui-kit/dashboard?state=pro&range=7d (npm run content:screenshots): the live count clicked, the whole dialog once the globe has drawn.

## Get started with SimpleDash

Page: `/docs/getting-started`

- [ ] `google-consent-screen` → `public/content/google-consent-screen.webp`
  - **Shows:** Google's consent screen for SimpleDash, asking for read-only access to Google Analytics
  - **Capture:** Sign in to simpledash.app with a test Google account and capture Google's consent screen (the one listing "See and download your Google Analytics data"). Crop to the dialog. Blur the email address.
- [x] `dashboard-overview` → `public/content/dashboard-overview.webp`
  - **Shows:** The SimpleDash dashboard on Last 7 days: Visitors, Page views, Avg. time and Signups, the visitors chart, and What changed
  - **Capture:** From /ui-kit/dashboard?state=pro&range=7d at 1440 px wide (npm run content:screenshots): from the top bar down to the What changed card.

## Google search insights

Page: `/docs/google-search`

- [x] `search-this-week` → `public/content/search-this-week.webp`
  - **Shows:** The This week panel in the Google search card: work on /blog/ga4-without-the-confusion, its signups from Google, a search that lost position, what to do, and Mark as done
  - **Capture:** From /ui-kit/dashboard?state=pro&range=30d (npm run content:screenshots): the Google search card from its title to the bottom of the This week panel.

## The Monday email

Page: `/docs/monday-email`

- [x] `monday-email` → `public/content/monday-email.webp`
  - **Shows:** The Monday email for one site: the summary line, four numbers, What moved, a What brings customers line, top sources and pages, and this week's Google search page
  - **Capture:** From /ui-kit/email at 760 px wide (npm run content:screenshots): the whole email card.

## Share your stats with a public page

Page: `/docs/public-page`

- [x] `public-page-settings` → `public/content/public-page-settings.webp`
  - **Shows:** The public page settings: the page turned on at simpledash.app/p/yoursite-com, the address, the cards to show, and search engine indexing
  - **Capture:** From /ui-kit/settings?state=public-on&page=site (npm run content:screenshots): the Public page section.

## Settings and billing

Page: `/docs/settings-and-billing`

- [x] `settings-pages` → `public/content/settings-pages.webp`
  - **Shows:** SimpleDash settings on the Plan & billing page, with the menu on the left: Profile, Plan & billing, Monday email, then each of your sites
  - **Capture:** From /ui-kit/settings?state=pro&page=billing at 1100 px wide (npm run content:screenshots): the top bar, the menu and the plan card.

## Choose what counts as a signup

Page: `/docs/signups`

- [x] `signups-picker` → `public/content/signups-picker.webp`
  - **Shows:** The Signups number with its picker open: Which event means a signup?, with sign_up chosen and a Save button
  - **Capture:** From /ui-kit/dashboard?state=no-signup-event (npm run content:screenshots): the Signups number with Choose your signup event open and sign_up picked.

## All your Google Analytics sites in one place

Page: `/docs/sites`

- [x] `site-menu` → `public/content/site-menu.webp`
  - **Shows:** The site menu open: Google Analytics sites grouped by account, a tick on the open site, and a gear next to each of your own sites
  - **Capture:** From /ui-kit/dashboard?state=pro (npm run content:screenshots): the site chip with its menu open.

## What brings customers

Page: `/docs/what-brings-customers`

- [x] `what-brings-customers-card` → `public/content/what-brings-customers-card.webp`
  - **Shows:** The What brings customers card with Sales selected: two highlight lines, the time from first visit, and sources with First and Last visit counts
  - **Capture:** From /ui-kit/dashboard?state=pro&range=30d (npm run content:screenshots): the whole card, Sales and By source selected.

## What changed

Page: `/docs/what-changed`

- [x] `what-changed-card` → `public/content/what-changed-card.webp`
  - **Shows:** The What changed card: Visitors up 13%, Google +194 opened to show its landing pages, and the Google searches whose clicks and position changed
  - **Capture:** From /ui-kit/dashboard?state=pro&range=7d (npm run content:screenshots): the whole card with the Google row opened.

## What counts as a sale

Page: `/docs/what-counts-as-a-sale`

- [x] `what-counts-as-a-sale` → `public/content/what-counts-as-a-sale.webp`
  - **Shows:** The What counts as a sale? setting with An event selected and purchase chosen, next to Nothing yet and Views of a page
  - **Capture:** From /ui-kit/settings?state=pro&page=site (npm run content:screenshots): the What counts as a sale? section.

## How to add Google Analytics 4 to a Carrd site

Page: `/guides/add-google-analytics-to-carrd`

- [ ] `carrd-site-analytics` → `public/content/carrd-site-analytics.webp`
  - **Shows:** Carrd's Site Analytics settings with Google Analytics selected as the provider and a GA4 Measurement ID
  - **Capture:** In the Carrd dashboard, open a site's Manage page → Analytics → Select Provider → Google Analytics. Capture the form with a placeholder G-XXXXXXXXXX ID before enabling.

## How to add Google Analytics 4 to a Framer site

Page: `/guides/add-google-analytics-to-framer`

- [ ] `framer-google-analytics` → `public/content/framer-google-analytics.webp`
  - **Shows:** Framer's Site Settings with a GA4 Measurement ID in the Google Analytics Measurement ID field
  - **Capture:** In a Framer project, open Site Settings and capture the "Google Analytics Measurement ID" field with a placeholder G-XXXXXXXXXX ID.

## How to add Google Analytics 4 to a Ghost site

Page: `/guides/add-google-analytics-to-ghost`

- [ ] `ghost-code-injection` → `public/content/ghost-code-injection.webp`
  - **Shows:** Ghost Admin's Code injection settings with the Google tag in the Site header field
  - **Capture:** In Ghost Admin, Settings → Code injection. Capture the Site header field with the Google tag pasted (placeholder G-XXXXXXXXXX ID).

## How to add Google Analytics 4 to a Lovable app

Page: `/guides/add-google-analytics-to-lovable`

- [ ] `lovable-index-html` → `public/content/lovable-index-html.webp`
  - **Shows:** index.html in a Lovable project with the Google tag in the head
  - **Capture:** In a Lovable project's code view, open index.html and capture the head with the Google tag added (placeholder G-XXXXXXXXXX ID).

## How to add Google Analytics 4 to Shopify

Page: `/guides/add-google-analytics-to-shopify`

- [ ] `shopify-google-youtube` → `public/content/shopify-google-youtube.webp`
  - **Shows:** Shopify's Google & YouTube app with a Google Analytics 4 property connected
  - **Capture:** In a Shopify development store, open the Google & YouTube app and capture the settings showing a connected Google Analytics property.

## How to add Google Analytics 4 to Squarespace

Page: `/guides/add-google-analytics-to-squarespace`

- [ ] `squarespace-ga4` → `public/content/squarespace-ga4.webp`
  - **Shows:** Squarespace's External API keys panel with a GA4 Measurement ID in the Google Analytics field
  - **Capture:** In Squarespace, Settings → Developer tools → External API keys. Capture the Google Analytics field with a placeholder G-XXXXXXXXXX ID.

## How to add Google Analytics 4 to a Webflow site

Page: `/guides/add-google-analytics-to-webflow`

- [ ] `webflow-google-analytics` → `public/content/webflow-google-analytics.webp`
  - **Shows:** Webflow's Site settings, Integrations, with a GA4 Measurement ID in the Google Analytics field
  - **Capture:** In Webflow, Site settings → Integrations → Google Analytics. Capture the field with a placeholder G-XXXXXXXXXX ID before saving.

## How to add Google Analytics 4 to your website

Page: `/guides/add-google-analytics-to-website`

- [x] `ga4-create-property` → `public/content/ga4-create-property.webp`
  - **Shows:** Google Analytics' Create a property page, step 1 of 4: property name, reporting time zone and currency
  - **Capture:** In analytics.google.com, start creating a new property and capture the "Property details" step showing the name, reporting time zone and currency fields.

## How to add Google Analytics 4 to Wix

Page: `/guides/add-google-analytics-to-wix`

- [ ] `wix-google-analytics` → `public/content/wix-google-analytics.webp`
  - **Shows:** Wix Marketing Integrations with Google Analytics connected using a GA4 Measurement ID
  - **Capture:** In a Wix dashboard, Marketing & SEO → Marketing Integrations → Google Analytics. Capture the connect form with a placeholder G-XXXXXXXXXX ID.

## How to add Google Analytics 4 to WordPress

Page: `/guides/add-google-analytics-to-wordpress`

- [ ] `wordpress-site-kit` → `public/content/wordpress-site-kit.webp`
  - **Shows:** Site Kit by Google's setup screen in WordPress, connecting Google Analytics
  - **Capture:** On a WordPress test site, install Site Kit by Google and capture the setup step where you connect Analytics (choosing a GA4 property).

## How to add Google Analytics 4 with Google Tag Manager

Page: `/guides/add-google-analytics-with-google-tag-manager`

- [ ] `gtm-google-tag` → `public/content/gtm-google-tag.webp`
  - **Shows:** Google Tag Manager's tag editor: a Google Tag with a G- Tag ID, firing on Initialization – All Pages
  - **Capture:** In Google Tag Manager, create a Google Tag with a placeholder G-XXXXXXXXXX ID and the Initialization – All Pages trigger. Capture the tag editor before saving.

## How to add and verify your site in Google Search Console

Page: `/guides/add-site-to-search-console`

- [x] `search-console-add-property` → `public/content/search-console-add-property.webp`
  - **Shows:** Search Console's 'Select property type' window: mysite.com typed in the Domain box, and the URL prefix box beside it
  - **Capture:** In Google Search Console, choose Add property, then Add a website, and capture the "Select property type" window with the Domain and URL prefix options. Type an example domain.

## How to use Google Analytics and Search Console in Cursor

Page: `/guides/connect-google-analytics-to-cursor`

- [ ] `cursor-mcp-connected` → `public/content/cursor-mcp-connected.webp`
  - **Shows:** Cursor's MCP list showing the SimpleDash server connected, with its tools listed
  - **Capture:** In Cursor: Customize, showing the simpledash server switched on and connected, with its tools listed. 1440 px wide, light theme.

## How to connect Google Analytics and Search Console to Gemini

Page: `/guides/connect-google-analytics-to-gemini`

- [x] `gemini-add-custom-app` → `public/content/gemini-add-custom-app.webp`
  - **Shows:** Gemini's Connect to an MCP server window, opened from Customise → Connectors → + Custom, with simpledash.app/mcp as the MCP server URL
  - **Capture:** On gemini.google.com: Customise → Connectors → + Custom, with https://simpledash.app/mcp pasted, before pressing Next. 1440 px wide, light theme.

## How to connect Google Analytics and Search Console to Perplexity

Page: `/guides/connect-google-analytics-to-perplexity`

- [ ] `perplexity-add-mcp-connector` → `public/content/perplexity-add-mcp-connector.webp`
  - **Shows:** Perplexity's Add MCP connector form with SimpleDash, the simpledash.app/mcp address and OAuth chosen under Advanced
  - **Capture:** In Perplexity: Plugins → Add custom → Add MCP connector → Remote, with "SimpleDash", the URL https://simpledash.app/mcp and Advanced open showing OAuth and Streamable HTTP. 1440 px wide, light theme.

## How to connect Google Search Console to ChatGPT

Page: `/guides/connect-google-search-console-to-chatgpt`

- [x] `chatgpt-add-mcp-server` → `public/content/chatgpt-add-mcp-server.webp`
  - **Shows:** ChatGPT's Add custom MCP server form, with SimpleDash as the name, simpledash.app/mcp as the server URL and OAuth selected
  - **Capture:** On chatgpt.com: Plugins → Add → Add custom MCP server, with "SimpleDash", the URL https://simpledash.app/mcp and OAuth chosen, just before Create as a plugin. 1440 px wide, light theme.

## How to connect Google Search Console to Claude

Page: `/guides/connect-google-search-console-to-claude`

- [ ] `claude-add-custom-connector` → `public/content/claude-add-custom-connector.webp`
  - **Shows:** Claude's Add custom connector dialog, with the name SimpleDash and the address simpledash.app/mcp filled in
  - **Capture:** In Claude on the web: Customize → Connectors → + Add → Add custom connector, with "SimpleDash" as the name and https://simpledash.app/mcp as the URL, just before pressing Add. 1440 px wide, light theme.

## How to exclude your own visits from Google Analytics 4

Page: `/guides/exclude-internal-traffic-ga4`

- [x] `ga4-internal-traffic-filter` → `public/content/ga4-internal-traffic-filter.webp`
  - **Shows:** GA4's Internal Traffic data filter: exclude events where traffic_type exactly matches internal, with Testing, Active and Inactive as the filter states
  - **Capture:** In GA4, Admin → Data filters → Internal Traffic. Capture the filter details and the filter state choices.

## How to track ChatGPT, Perplexity and Claude traffic in GA4

Page: `/guides/ga4-ai-traffic`

- [x] `ga4-ai-assistant-channel` → `public/content/ga4-ai-assistant-channel.webp`
  - **Shows:** GA4's Traffic acquisition table for simpledash.app over 28 days: Referral 39 sessions, AI Assistant 32, Direct 29, Organic Search 17, Organic Social 9, Unassigned 4
  - **Capture:** In GA4, Reports → Traffic acquisition, last 28 days, with the first column on Session primary channel group. Capture the table with the AI Assistant row.
- [x] `ga4-ai-channel-regex` → `public/content/ga4-ai-channel-regex.webp`
  - **Shows:** GA4's Create new channel form: a channel named AI assistants, with Source set to partially matches regex and the list of assistant sources
  - **Capture:** In GA4, Admin → Channel groups → Create new channel group → Add new channel. Name it AI assistants, add a Source condition with partially matches regex, and capture the condition before saving.

## How to use GA4's built-in dashboard, and when it's not enough

Page: `/guides/ga4-built-in-dashboard`

- [x] `ga4-dashboard-add-chart` → `public/content/ga4-dashboard-add-chart.webp`
  - **Shows:** GA4's dashboard editor with the Add chart menu open: Scorecard, Table, Line, Bar, Doughnut and Funnel, and the Data panel on the right
  - **Capture:** In GA4, Reports → Create → Dashboard, then open Add chart. Capture the editor with the menu open and the Data panel, without the account picker or your photo.

## GA4 data retention: what it is and what to set

Page: `/guides/ga4-data-retention`

- [x] `ga4-data-retention` → `public/content/ga4-data-retention.webp`
  - **Shows:** GA4's Data retention page: event data retention open, with 2 months and 14 months to choose from, and user data retention below it
  - **Capture:** In GA4, Admin → Data retention. Open the event data retention menu and capture it with both choices showing.

## What are key events in GA4, and how to mark one

Page: `/guides/ga4-key-events`

- [x] `ga4-mark-key-event` → `public/content/ga4-mark-key-event.webp`
  - **Shows:** GA4's Events page in Admin, Recent events tab: a star next to each event, sign_up among them, and the note 'To mark an event as a key event, select the star next to the event name'
  - **Capture:** In GA4, open Admin → Data display → Events on a property that has a sign_up (or similar) event. Capture the Recent events tab with the stars and the note above it.

## Why is GA4 so hard to use? And what to look at instead

Page: `/guides/ga4-too-complicated`

- [x] `ga4-traffic-acquisition` → `public/content/ga4-traffic-acquisition.webp`
  - **Shows:** GA4's Traffic acquisition report for simpledash.app, under Business objectives → Generate leads, titled 'Session primary channel group (Default channel group)', with sessions by channel per day
  - **Capture:** In GA4, Reports → Traffic acquisition, last 28 days. Capture the reports menu, the report's title, the chart and the column names, without the account picker or your photo.

## Why Stripe gets the credit for your sales in GA4, and how to fix it

Page: `/guides/ga4-unwanted-referrals-stripe`

- [x] `ga4-unwanted-referrals` → `public/content/ga4-unwanted-referrals.webp`
  - **Shows:** GA4's List unwanted referrals, opened from the Google tag's settings: Referral domain contains checkout.stripe.com, and Referral domain contains paypal.com
  - **Capture:** In GA4: Admin → Data streams → web stream → Configure tag settings → Settings → Show more → List unwanted referrals. Add "Referral domain contains" checkout.stripe.com and paypal.com and capture the screen before saving. Blur the tag ID.

## Google Analytics vs Search Console: what's the difference?

Page: `/guides/google-analytics-vs-search-console`

- [x] `search-console-performance` → `public/content/search-console-performance.webp`
  - **Shows:** Search Console's Performance report for simpledash.app over 3 months: total clicks, total impressions, average CTR and average position, with clicks and impressions by day
  - **Capture:** In Search Console, Performance → Search results for your site, 3 months, with Total clicks and Total impressions ticked. Capture the date buttons, the four totals and the chart.

## Google Search Console MCP server: local or hosted?

Page: `/guides/google-search-console-mcp-server`

- [x] `ai-assistant-flow` → `public/content/ai-assistant-flow.webp`
  - **Shows:** How a hosted MCP server works: you ask your assistant, SimpleDash answers in plain words with read-only access, reading Google Analytics 4 and Search Console
  - **Capture:** A diagram: your assistant → SimpleDash (one link, read-only, totals only, cached) → Google Analytics 4 and Search Console. Made from an HTML drawing with headless Chrome.

## Keyword cannibalization: what it is and how to find it in Search Console

Page: `/guides/keyword-cannibalization`

- [x] `search-console-query-pages` → `public/content/search-console-query-pages.webp`
  - **Shows:** Search Console's Performance report filtered to the search engaged sessions, with the Pages tab showing two glossary pages: 9 and 3 impressions
  - **Capture:** In Search Console: Performance → Search results, last 3 months, filtered to one query (the +New → Query filter), with the Pages tab open showing two pages and their impressions, clicks and position. 1440 px wide.

## How to find searches you're almost on page 1 for

Page: `/guides/keywords-close-to-page-1`

- [x] `search-console-position-filter` → `public/content/search-console-position-filter.webp`
  - **Shows:** Search Console's queries table with one position filter, sorted by impressions: ga4 hard to use at 10.9, new user vs returning users at 15.3, simple dash at 7.1
  - **Capture:** In Search Console's Performance report, add a Position smaller than 15.5 filter on the Queries table and sort by impressions. Capture the table (blur queries if they're private).

## Why are my pages not indexed by Google?

Page: `/guides/pages-not-indexed`

- [x] `search-console-page-indexing` → `public/content/search-console-page-indexing.webp`
  - **Shows:** Search Console's Why pages aren't indexed table for simpledash.app: noindex 7, Not found 7, Page with redirect 3, Blocked by robots.txt 1, Discovered not indexed 7, Crawled not indexed 5
  - **Capture:** In Search Console: Indexing → Pages, showing the chart and the "Why pages aren't indexed" table with a few reasons (such as Crawled - currently not indexed, Page with redirect, Not found (404)). 1440 px wide.

## How to share your Google Analytics stats publicly

Page: `/guides/public-analytics-page`

- [x] `public-stats-page` → `public/content/public-stats-page.webp`
  - **Shows:** A SimpleDash public stats page on Last 30 days: Visitors and Page views, the visitors chart, and the Sources and Top pages lists
  - **Capture:** From /ui-kit/public?range=30d at 1280 px wide (npm run content:screenshots): from the date menu to the first row of lists.

## How to track signups in Google Analytics 4

Page: `/guides/track-signups-ga4`

- [x] `ga4-create-event-signup` → `public/content/ga4-create-event-signup.webp`
  - **Shows:** GA4's Create an event panel: the name sign_up, Create without code on the simpledash.app stream, page_view as the trigger and /welcome in the URL field
  - **Capture:** In GA4, Admin → Data display → Events → Create event. Name it sign_up, keep Create without code, choose page_view and type /welcome in URL, then capture the panel before creating it.
