import { Container } from "@/components/shared/container";
import { HeroCta } from "./account-link";
import { brand } from "@/config/theme";
import { plan, TRIAL_DAYS } from "@/config/plans";
import { formatPrice } from "@/lib/format";

/**
 * The headline and button. The headline and subheadline come from docs/KEYWORD-RESEARCH.md
 * section 4 (Nov 8, 2026), replacing the roadmap's first wording.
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
          className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
        >
          {brand.tagline}
        </h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{brand.description}</p>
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
