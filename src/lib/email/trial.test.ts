import { describe, expect, it } from "vitest";
import { trialEmail, trialEmailText } from "./trial";

const input = {
  trialEndsAt: new Date("2026-12-28T12:00:00Z"),
  billingUrl: "https://simpledash.app/settings/billing",
  dashboardUrl: "https://simpledash.app/dashboard",
};

describe("trialEmail", () => {
  it("warns before the trial ends, with the date and the prices from plans.ts", () => {
    const email = trialEmail("ending", input);
    expect(email.subject).toBe("Your SimpleDash trial ends on 28 Dec 2026");
    expect(email.paragraphs.join(" ")).toContain("$4.90 a month or $49 a year (2 months free)");
    expect(email.paragraphs.join(" ")).toContain("Nothing is deleted.");
    expect(email.button).toEqual({ label: "Subscribe", href: input.billingUrl });
  });

  it("says what pauses when it ended, and that nothing is deleted", () => {
    const email = trialEmail("ended", input);
    expect(email.heading).toBe("Your free trial has ended");
    expect(email.paragraphs[0]).toContain("Your sites, notes and settings are kept");
  });

  it("tells accounts from before the trial that Free is ending, and when", () => {
    const email = trialEmail("plan_change", input);
    expect(email.subject).toContain("until 28 Dec 2026");
    expect(email.paragraphs[0]).toContain("there is no free plan any more");
    expect(email.button.href).toBe(input.dashboardUrl);
  });

  it("has a plain-text copy with the link", () => {
    const text = trialEmailText(trialEmail("ending", input));
    expect(text.startsWith("Your free trial ends on 28 Dec 2026\n")).toBe(true);
    expect(text.endsWith(`Subscribe: ${input.billingUrl}`)).toBe(true);
  });
});
