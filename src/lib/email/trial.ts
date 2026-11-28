import { plan, TRIAL_DAYS } from "@/config/plans";
import { brand } from "@/config/theme";
import { monthsFreeOnYearly } from "@/lib/billing/prices";
import { formatDate, formatPrice } from "@/lib/format";

/**
 * The account emails about the free trial (docs/SPEC.md section 16), in plain words. Pure,
 * so it is tested; src/lib/jobs/trial-emails.tsx sends them.
 * - `ending`: 3 days before the trial ends.
 * - `ended`: on the day it ended, unpaid.
 * - `plan_change`: once, to accounts from before the trial (Nov 2026): Free is ending.
 */
export type TrialEmailKind = "ending" | "ended" | "plan_change";

export type TrialEmail = {
  subject: string;
  preview: string;
  heading: string;
  paragraphs: string[];
  button: { label: string; href: string };
};

export function trialEmail(
  kind: TrialEmailKind,
  input: { trialEndsAt: Date; billingUrl: string; dashboardUrl: string },
): TrialEmail {
  const ends = formatDate(input.trialEndsAt);
  const price = `${formatPrice(plan.prices.month)} a month or ${formatPrice(plan.prices.year)} a year (${monthsFreeOnYearly()} months free)`;
  switch (kind) {
    case "ending":
      return {
        subject: `Your ${brand.name} trial ends on ${ends}`,
        preview: `Subscribe before ${ends} to keep your dashboard, the Monday email and your public pages.`,
        heading: `Your free trial ends on ${ends}`,
        paragraphs: [
          `After that, your dashboard, the Monday email and your public pages pause until you subscribe. Nothing is deleted.`,
          `${brand.name} is ${price}, tax included, for all your sites. Subscribe now and your first payment is still on ${ends}.`,
        ],
        button: { label: "Subscribe", href: input.billingUrl },
      };
    case "ended":
      return {
        subject: `Your ${brand.name} trial has ended`,
        preview: "Your sites and settings are kept. Subscribe to see your numbers again.",
        heading: "Your free trial has ended",
        paragraphs: [
          `Your dashboard, the Monday email and your public pages are paused. Your sites, notes and settings are kept, and everything comes back the moment you subscribe.`,
          `${brand.name} is ${price}, tax included, for all your sites.`,
          `Not for you? You can delete your account in Settings at any time.`,
        ],
        button: { label: "Subscribe", href: input.billingUrl },
      };
    case "plan_change":
      return {
        subject: `${brand.name} is changing: everything is yours until ${ends}`,
        preview: `There's no free plan any more. Until ${ends} you get everything, with no card.`,
        heading: `Everything is unlocked until ${ends}`,
        paragraphs: [
          `${brand.name} now has one plan with everything, and there is no free plan any more. Your account has a free trial of ${TRIAL_DAYS} days from today, until ${ends}, with 12 months of history, the Monday email, Google search insights and what brings customers. No card needed.`,
          `After ${ends}, it's ${price}, tax included, for all your sites. If you don't subscribe, everything pauses and nothing is deleted.`,
        ],
        button: { label: "Open my dashboard", href: input.dashboardUrl },
      };
  }
}

/** The plain-text copy of a trial email. */
export function trialEmailText(email: TrialEmail): string {
  return [
    email.heading,
    "",
    ...email.paragraphs.flatMap((p) => [p, ""]),
    `${email.button.label}: ${email.button.href}`,
  ].join("\n");
}
