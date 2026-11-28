/**
 * Content addresses that moved or were removed (docs/CONTENT-PLAN.md section 15, rules 2
 * and 7). Each one answers 301 to the closest page, its Markdown copy too, so links and
 * search results keep working. `redirects.test.ts` checks every target exists, with no
 * chains and no loops. Plain values only: next.config.ts reads this list.
 */
export const contentRedirects = [
  // Revenue from Stripe was removed (Nov 28, 2026): sales now come from GA4 only.
  { from: "/docs/revenue", to: "/docs/what-brings-customers" },
  { from: "/guides/stripe-restricted-key", to: "/guides/track-purchases-ga4" },
] as const satisfies readonly { from: `/${string}`; to: `/${string}` }[];

/** The redirects for next.config.ts: each page and its Markdown copy, always 301. */
export function nextRedirects() {
  return contentRedirects.flatMap(({ from, to }) => [
    { source: from, destination: to, statusCode: 301 as const },
    { source: `${from}.md`, destination: `${to}.md`, statusCode: 301 as const },
  ]);
}
