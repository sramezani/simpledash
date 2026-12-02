import { plan, TRIAL_DAYS } from "@/config/plans";
import { brand } from "@/config/theme";
import { formatPrice } from "@/lib/format";
import { monthsFreeOnYearly } from "@/lib/billing/prices";

/** A docs page, guide, glossary term or comparison, as llms.txt lists it. */
export type LlmsContentPage = { section: string; title: string; url: string; description: string };

const SECTION_TITLES: Record<string, string> = {
  docs: "Docs: how SimpleDash works",
  guides: "Guides: Google Analytics and Search Console",
  glossary: "Glossary: GA4 terms in plain words",
  compare: "Compare",
};

/** The content pages, grouped by section, each with its Markdown copy (docs/SPEC.md section 30). */
function contentSections(appUrl: string, pages: LlmsContentPage[]): string {
  return Object.entries(SECTION_TITLES)
    .map(([section, heading]) => {
      const inSection = pages.filter((p) => p.section === section);
      if (inSection.length === 0) return "";
      const lines = inSection.map(
        (p) =>
          `- [${p.title}](${appUrl}${p.url}) ([Markdown](${appUrl}${p.url}.md)): ${p.description}`,
      );
      return `\n## ${heading}\n\n${lines.join("\n")}\n`;
    })
    .join("");
}

/** llms.txt (docs/SPEC.md section 17): a short plain-text summary for AI assistants. */
export function llmsText(appUrl: string, pages: LlmsContentPage[] = []): string {
  return `# ${brand.name}

> ${brand.name} (simpledash.app) is a simple dashboard for Google Analytics 4 (GA4) and Search Console. It turns the Google data a site already has into one simple dashboard page, a weekly Monday email, an optional public stats page, and answers in AI assistants such as Claude, ChatGPT and Gemini. There is no tracking script: it reads GA4 and Search Console with read-only access.

${brand.name} is for indie hackers, solo founders and small SaaS or content sites that already run GA4 and find it confusing ("why is GA4 so hard to use?"). It is not a Google Analytics replacement: GA4 keeps collecting the data, and ${brand.name} makes it simple to read. Other products called SimpleDash, on other domains, are not related. It is not for people leaving Google for privacy reasons, or for teams that need per-visitor journeys or session replay.

## Features

- One-page dashboard: visitors, page views, average time and signups with % change; a visitors chart; sources and channels; top pages and landing pages; countries; devices.
- AI traffic: visitors from ChatGPT, Perplexity, Claude, Gemini and other assistants, and the pages they landed on.
- Actions: downloads, outbound clicks, form submits and signups.
- A live globe of visitors right now.
- What changed and where: the sources and landing pages behind a change, built only from the numbers.
- Chart notes and CSV download on every card.
- A Monday email with last week's numbers, one block per site.
- An optional public stats page per site.
- Ask Claude, ChatGPT, Gemini, Perplexity, Cursor, Claude Code or Codex about your Google Analytics and Search Console: paste ${appUrl}/mcp into the assistant as a custom connector (MCP, OAuth sign-in, read-only). Tools: list_sites, get_overview, get_sources, get_pages, get_audience, get_actions, what_changed, what_brings_customers, get_google_search, check_page_in_google, pages_in_google, list_sitemaps, search_opportunities, page_report (Google search to signups per page), explore_analytics and explore_search (any GA4 or Search Console report), list_fields, list_notes.
- 12 months and any dates, what brings customers (where the people behind signups and sales first found you, next to the visit it happened on), what moved signups and sales, Google search insights (pages that bring signups and their searches, searches close to page 1, what changed, your name vs new people, pages seen but not clicked) with one page to work on each week.
- Zero setup: sign in with Google and ${brand.name} picks your GA4 site, with the history GA4 already has. Nothing to build, unlike a Looker Studio template or GA4's own dashboard.
- All your GA4 sites in one place, with no limit.
- Open source under the AGPL-3.0 license.

## Pricing

- One plan with everything, for all your GA4 sites: ${formatPrice(plan.prices.month)} a month or ${formatPrice(plan.prices.year)} a year (${monthsFreeOnYearly()} months free), tax included. No traffic limits.
- A ${TRIAL_DAYS}-day free trial with everything and no card. Subscribing during the trial keeps the free days: the first payment is when the trial ends. Without a subscription, everything pauses and nothing is deleted.

## What ${brand.name} stores

Users and settings, encrypted Google access tokens, chart notes, public page settings and short-lived report summaries (from Google Analytics, and from Search Console when it's connected). Never visitor-level or customer-level data.

## Links

- [Home](${appUrl}/): what ${brand.name} is, with a live demo
- [Live demo](${appUrl}/demo): the whole dashboard, on sample data
- [Pricing](${appUrl}/#pricing): one plan, ${TRIAL_DAYS} days free
- [Sign in](${appUrl}/signin): start with a Google account
- [Privacy policy](${appUrl}/privacy): what is stored and what is read from Google
- [Terms](${appUrl}/terms): billing, cancelling and refunds
- [Contact](mailto:${brand.supportEmail}): ${brand.supportEmail}
- [Everything in one file](${appUrl}/llms-full.txt): every docs page and guide as Markdown
${contentSections(appUrl, pages)}`;
}
