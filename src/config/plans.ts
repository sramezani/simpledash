/**
 * The plan, its price and the free trial (docs/SPEC.md section 16). The only place they are
 * written: the pricing section, the subscribe screens, settings, structured data, llms.txt,
 * the terms and every server-side check read them from here. Prices are in US dollars, tax
 * included.
 *
 * One plan with everything, for all your sites, after a free trial with no card
 * (Siamak, Nov 28, 2026). There is no free plan.
 */
export const currency = "USD";
export const taxIncluded = true;

/** The free trial: everything, from the day you sign up, with no card. */
export const TRIAL_DAYS = 30;

export const plan = {
  /** The value in the billing table. Never shown. */
  id: "pro",
  name: "SimpleDash",
  prices: { month: 4.9, year: 49 },
  features: [
    "All your Google Analytics sites",
    "12 months and any dates",
    "Every action people take, in plain words",
    "The Monday email",
    "Google search insights, and one page to work on each week",
    "What brings customers: first and last visit",
    "Public stats pages",
    "No traffic limits",
  ],
} as const;

export type PlanId = typeof plan.id;
export type BillingInterval = keyof typeof plan.prices;
export const billingIntervals = ["month", "year"] as const satisfies readonly BillingInterval[];
