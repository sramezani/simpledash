import { plan, TRIAL_DAYS } from "@/config/plans";
import { monthsFreeOnYearly } from "@/lib/billing/prices";
import { formatPrice } from "@/lib/format";

/**
 * Plan facts inside content (docs/SPEC.md section 30), read from src/config/plans.ts so a
 * page can never show an old price. A test fails if content types a price itself.
 */

/** "$4.90" or "$49". */
export function Price({ interval }: { interval: "month" | "year" }) {
  return <>{formatPrice(plan.prices[interval])}</>;
}

/** How long the free trial is: "30". */
export function TrialDays() {
  return <>{TRIAL_DAYS}</>;
}

/** "2": the months a yearly plan saves against monthly. */
export function MonthsFree() {
  return <>{monthsFreeOnYearly()}</>;
}

/** The plan's feature list, exactly as the pricing section shows it. */
export function PlanFeatures() {
  return (
    <ul>
      {plan.features.map((feature) => (
        <li key={feature}>{feature}</li>
      ))}
    </ul>
  );
}
