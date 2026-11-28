import { ArrowRightIcon } from "lucide-react";
import { CheckoutEvent } from "@/components/dashboard/analytics-events";
import { BillingSwitch } from "@/components/shared/billing-switch";
import { PlanCard } from "@/components/shared/plan-card";
import { Button } from "@/components/ui/button";
import { plan, type BillingInterval } from "@/config/plans";
import { yearlyLabel, yearlySaving } from "@/lib/billing/prices";
import { cn } from "@/lib/utils";

/**
 * Subscribing (docs/SPEC.md section 16): the Monthly / Yearly switch above the plan's
 * compact card and one submit button. A plain form post with `interval`, so it needs no
 * JavaScript. Used by Settings → Billing and the "trial ended" screen.
 */
export function SubscribeForm({
  action,
  defaultInterval = "month",
  note,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  /** Where the switch starts. */
  defaultInterval?: BillingInterval;
  /** Under the plan's name, e.g. "Your first payment is on 10 Dec, when the trial ends." */
  note?: string;
  className?: string;
}) {
  return (
    <form action={action} className={cn("group/billing @container flex flex-col gap-4", className)}>
      <CheckoutEvent />
      <BillingSwitch
        yearlyLabel={yearlyLabel()}
        defaultValue={defaultInterval}
        className="self-start"
      />
      <PlanCard
        size="compact"
        name={plan.name}
        summary={note ?? "Everything, for all your sites."}
        prices={plan.prices}
        yearlySaving={yearlySaving(plan.prices)}
        features={plan.features}
        footer={
          <Button type="submit" className="h-10 gap-2">
            Subscribe
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Button>
        }
      />
    </form>
  );
}
