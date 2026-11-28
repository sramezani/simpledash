import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** "12 days left" / "Last day" of the free trial. */
export function trialDaysWords(daysLeft: number): string {
  return daysLeft <= 1 ? "Last day" : `${daysLeft} days left`;
}

/**
 * The free trial in the top bar (docs/SPEC.md section 16): "Free trial · 12 days left ·
 * Subscribe", linking to Plan & billing. Quiet until the last 3 days, then amber.
 */
export function TrialChip({ daysLeft, href }: { daysLeft: number; href: string }) {
  const soon = daysLeft <= 3;
  return (
    <Link
      href={href as Route}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap transition-colors duration-150 ease-out pointer-coarse:h-11",
        soon
          ? "border-warning/40 bg-warning/10 text-foreground hover:bg-warning/15"
          : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span className="hidden sm:inline">Free trial ·</span>
      <span className={cn(soon && "font-medium")}>{trialDaysWords(daysLeft)}</span>
      <span aria-hidden="true" className="hidden sm:inline">
        ·
      </span>
      <span className="font-medium text-primary sm:inline">
        <span className="sr-only sm:not-sr-only">Subscribe</span>
      </span>
    </Link>
  );
}
