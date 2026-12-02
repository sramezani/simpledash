import { Container } from "@/components/shared/container";
import { HeroCta } from "./account-link";
import { brand } from "@/config/theme";
import { plan, TRIAL_DAYS } from "@/config/plans";
import { formatPrice } from "@/lib/format";
import { RollingAssistant } from "./rolling-assistant";

/**
 * The headline and button (docs/SPEC.md section 17; Siamak's headline, Dec 2, 2026). The pill
 * and the subheadline spell out "Google Analytics", which people search for.
 */
export function Hero() {
  return (
    <section id="hero" aria-labelledby="hero-title" className="scroll-mt-4 pt-14 pb-10 sm:pt-20">
      <Container className="flex flex-col items-center gap-6 text-center">
        <p className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
          Works with the Google Analytics 4 you already have
        </p>
        <h1
          id="hero-title"
          className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl xl:text-6xl"
        >
          <span className="block">{brand.tagline}</span>{" "}
          {/* The name sits under the line on small screens, and at its end on wide ones. */}
          <span className="ai-center flex flex-col items-center leading-[1.2] lg:flex-row lg:justify-center lg:gap-x-[0.25em] lg:text-left">
            On one page, or just ask <RollingAssistant />
          </span>
        </h1>
        <p className="max-w-3xl text-lg text-pretty text-muted-foreground">{brand.description}</p>
        <div className="flex flex-col items-center gap-2">
          <HeroCta startLabel={`Try it free for ${TRIAL_DAYS} days`} />
          <p className="text-xs text-muted-foreground signed-in:hidden">
            {TRIAL_DAYS} days free · no card · read-only access · then{" "}
            {formatPrice(plan.prices.month)} a month
          </p>
        </div>
      </Container>
    </section>
  );
}
