import { describe, expect, it } from "vitest";
import { plan, TRIAL_DAYS } from "./plans";
import { brand } from "./theme";

describe("plans", () => {
  it("is one plan with a monthly and a yearly price", () => {
    expect(plan.prices).toEqual({ month: 4.9, year: 49 });
    expect(plan.features.length).toBeGreaterThan(0);
  });

  it("matches the trial length typed in the brand lines (theme.ts has no imports)", () => {
    expect(brand.description).toContain(`${TRIAL_DAYS} days free.`);
    expect(brand.summary).toContain(`${TRIAL_DAYS} days free.`);
    expect(`${brand.title} ${brand.description} ${brand.summary}`).not.toMatch(/\bFree\.$/);
  });
});
