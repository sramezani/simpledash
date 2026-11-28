import { plan, type BillingInterval } from "@/config/plans";
import { formatDate, formatPrice } from "@/lib/format";
import type { Access } from "./plan";

type Prices = { month: number; year: number };

/** Rounds money to cents, so 12 × 4.9 − 49 is 9.8, not 9.800000000000004. */
const cents = (amount: number) => Math.round(amount * 100) / 100;

/** Months saved by paying yearly, from the prices: (12 × 4.90 − 49) ÷ 4.90 = 2. Never typed by hand. */
export function monthsFreeOnYearly(prices: Prices = plan.prices): number {
  return Math.round((12 * prices.month - prices.year) / prices.month);
}

/** "$4.90 a month" / "$49 a year". */
export function priceInWords(interval: BillingInterval, prices: Prices = plan.prices): string {
  return `${formatPrice(prices[interval])} a ${interval}`;
}

/** "Yearly · 2 months free". */
export function yearlyLabel(): string {
  return `Yearly · ${monthsFreeLabel()}`;
}

/**
 * The account in plain words for Settings → Billing (docs/SPEC.md section 16): "Free trial ·
 * 12 days left · ends on 10 Dec 2026", "Trial ended on 28 Nov 2026", "$49 a year · renews on
 * 11 Oct 2027", "$4.90 a month · ends on 4 Dec 2026".
 */
export function accessInWords(state: Access): string {
  if (state.kind === "trial") {
    const left = state.daysLeft === 1 ? "last day" : `${state.daysLeft} days left`;
    return `Free trial · ${left} · ends on ${formatDate(state.endsAt)}`;
  }
  if (state.kind === "ended") return `Free trial ended on ${formatDate(state.endedAt)}`;
  const parts: string[] = [];
  if (state.interval) parts.push(priceInWords(state.interval));
  else parts.push("Subscribed");
  if (state.renewsAt) {
    parts.push(
      `${state.cancelAtPeriodEnd ? "ends on" : "renews on"} ${formatDate(state.renewsAt)}`,
    );
  }
  return parts.join(" · ");
}

/** "2 months free", for the note next to the Monthly / Yearly switch. */
export function monthsFreeLabel(prices: Prices = plan.prices): string {
  const free = monthsFreeOnYearly(prices);
  return `${free} ${free === 1 ? "month" : "months"} free`;
}

/** What paying yearly saves: 12 × $4.90 − $49 = $9.80. */
export function yearlySaving(prices: Prices = plan.prices): number {
  return cents(12 * prices.month - prices.year);
}
