import { BillingSwitch } from "@/components/shared/billing-switch";
import { Container } from "@/components/shared/container";
import { PlanCard } from "@/components/shared/plan-card";
import { plan, TRIAL_DAYS } from "@/config/plans";
import { monthsFreeLabel, yearlySaving } from "@/lib/billing/prices";
import { StartButton } from "./account-link";
import { HandNote } from "./hand-note";

/** How the free trial runs, in three plain steps. */
const trialSteps = [
  {
    title: "Day 1: sign in with Google",
    body: "Everything is on, for all your sites. No card.",
  },
  {
    title: "Any day: subscribe",
    body: "Your first payment is on the day the trial ends, so subscribing early costs no free days.",
  },
  {
    title: `Day ${TRIAL_DAYS}: your choice`,
    body: "Not subscribed? Everything pauses. Nothing is deleted, and it all comes back when you subscribe.",
  },
];

/**
 * The pricing section (`#pricing`, docs/SPEC.md sections 16 and 17). Everything on the
 * card comes from src/config/plans.ts. The Monthly / Yearly switch is CSS only: the pill
 * slides, the price rolls to the new number and "Save $9.80" opens for Yearly.
 */
export function Pricing() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="scroll-mt-16 border-t bg-card py-16 sm:py-24"
    >
      <Container className="group/billing flex flex-col items-center gap-10">
        <div className="flex max-w-xl flex-col items-center gap-3 text-center">
          <h2 id="pricing-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            One simple price, {TRIAL_DAYS} days free
          </h2>
          <p className="text-pretty text-muted-foreground">
            Everything, for all your sites. No traffic limits, because we store almost nothing.
            Prices include tax.
          </p>
        </div>
        <div className="relative pt-8">
          <HandNote arrow="down-left" className="absolute top-0 left-[64%] text-primary">
            {monthsFreeLabel()}
          </HandNote>
          <BillingSwitch
            name="pricing-interval"
            yearlyLabel="Yearly"
            yearlyNote={`· ${monthsFreeLabel()}`}
            size="md"
          />
        </div>
        <div className="grid w-full max-w-3xl gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <PlanCard
            highlight
            name={plan.name}
            summary="Everything, for all your sites."
            prices={plan.prices}
            yearlySaving={yearlySaving(plan.prices)}
            features={plan.features}
            footer={
              <div className="flex flex-col gap-2.5">
                <StartButton label={`Try it free for ${TRIAL_DAYS} days`} />
                <p className="text-center text-sm text-pretty text-muted-foreground">
                  No card needed. Cancel any time.
                </p>
              </div>
            }
          />
          <div className="flex flex-col gap-5 rounded-3xl border bg-background p-7 sm:p-8">
            <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              How the free month works
            </h3>
            <ol className="flex flex-col gap-5">
              {trialSteps.map((step, i) => (
                <li key={step.title} className="flex gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="text-sm text-pretty text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}
