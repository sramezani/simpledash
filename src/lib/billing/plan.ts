import { TRIAL_DAYS, type PlanId } from "@/config/plans";

/**
 * Access (docs/SPEC.md section 16). Pure, so it is tested.
 * - Paid: the Stripe subscription is active, trialing (subscribed during the free month) or
 *   past due.
 * - Trial: everyone else, for TRIAL_DAYS from sign-up, with everything and no card.
 * - Ended: the trial is over and nothing is paid. Everything pauses; nothing is deleted.
 */

export const PAID_STATUSES = ["active", "trialing", "past_due"] as const;

const DAY = 24 * 60 * 60 * 1000;

export type BillingFacts = {
  status: string | null;
  /** Set by the webhook from the subscription's price; null before the first payment. */
  plan?: PlanId | null;
  planInterval: "month" | "year" | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** When the free trial ends (or ended). */
  trialEndsAt: Date;
};

export type Access =
  | {
      kind: "paid";
      interval: "month" | "year" | null;
      renewsAt: Date | null;
      cancelAtPeriodEnd: boolean;
      pastDue: boolean;
    }
  | { kind: "trial"; endsAt: Date; daysLeft: number }
  | { kind: "ended"; endedAt: Date };

export const isPaidStatus = (status: string | null) =>
  !!status && (PAID_STATUSES as readonly string[]).includes(status);

/** When a trial that starts now ends. */
export function trialEnd(start: Date): Date {
  return new Date(start.getTime() + TRIAL_DAYS * DAY);
}

/** Whole days left, counting today: 1 on the last day. */
export function daysLeft(endsAt: Date, now: Date): number {
  return Math.max(1, Math.ceil((endsAt.getTime() - now.getTime()) / DAY));
}

/**
 * What the account can use now. `staff` (an address in ADMIN_EMAILS) always has access,
 * like a subscription: SimpleDash's own sites and public page never pause.
 */
export function access(b: BillingFacts, now: Date = new Date(), staff = false): Access {
  if (staff && !isPaidStatus(b.status)) {
    return {
      kind: "paid",
      interval: null,
      renewsAt: null,
      cancelAtPeriodEnd: false,
      pastDue: false,
    };
  }
  if (isPaidStatus(b.status)) {
    return {
      kind: "paid",
      interval: b.planInterval,
      renewsAt: b.currentPeriodEnd,
      cancelAtPeriodEnd: b.cancelAtPeriodEnd,
      pastDue: b.status === "past_due",
    };
  }
  if (b.trialEndsAt.getTime() > now.getTime()) {
    return { kind: "trial", endsAt: b.trialEndsAt, daysLeft: daysLeft(b.trialEndsAt, now) };
  }
  return { kind: "ended", endedAt: b.trialEndsAt };
}

/** True while the trial runs or the account pays: the numbers, emails and public pages work. */
export const hasAccess = (a: Access): boolean => a.kind !== "ended";

/** Public pages say "Powered by SimpleDash" until the account pays. */
export const showsPoweredBy = (a: Access): boolean => a.kind !== "paid";

/** Stripe needs a trial end at least 48 hours away; closer than that, the first payment is now. */
const MIN_TRIAL_END_MS = 48 * 60 * 60 * 1000 + 5 * 60 * 1000;

/**
 * When the first payment should be, for someone subscribing during the free trial: the
 * trial's last day, so subscribing early never costs free days. Null when it's too close
 * (or over), and Stripe charges at once. Unix seconds, as Stripe wants it.
 */
export function keepTrialUntil(trialEndsAt: Date, now: Date = new Date()): number | null {
  if (trialEndsAt.getTime() - now.getTime() < MIN_TRIAL_END_MS) return null;
  return Math.floor(trialEndsAt.getTime() / 1000);
}
