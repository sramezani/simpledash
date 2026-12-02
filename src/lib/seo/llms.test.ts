import { describe, expect, it } from "vitest";
import { llmsText } from "./llms";

describe("llmsText", () => {
  const text = llmsText("https://simpledash.app");

  it("states the plan's prices and the free trial from plans.ts", () => {
    expect(text).toContain(
      "- One plan with everything, for all your GA4 sites: $4.90 a month or $49 a year (2 months free), tax included.",
    );
    expect(text).toContain("- A 30-day free trial with everything and no card.");
    expect(text).not.toMatch(/up to \d+ sites/i);
    expect(text).not.toMatch(/\bFree\b(?! trial)/);
    expect(text).not.toContain("Pro");
    expect(text).not.toContain("Stripe");
  });

  it("links the key pages, including pricing", () => {
    expect(text).toContain("[Pricing](https://simpledash.app/#pricing)");
    expect(text).toContain("[Privacy policy](https://simpledash.app/privacy)");
    expect(text.startsWith("# SimpleDash")).toBe(true);
    expect(text).toContain(
      "> SimpleDash (simpledash.app) is a simple dashboard for Google Analytics 4 (GA4) and Search Console.",
    );
  });

  it("lists content pages by section, each with its Markdown copy", () => {
    const withPages = llmsText("https://simpledash.app", [
      { section: "docs", title: "Plans", url: "/docs/plans", description: "Price and trial." },
      {
        section: "guides",
        title: "AI traffic",
        url: "/guides/ga4-ai-traffic",
        description: "See it.",
      },
    ]);
    expect(withPages).toContain("## Docs: how SimpleDash works");
    expect(withPages).toContain(
      "- [Plans](https://simpledash.app/docs/plans) ([Markdown](https://simpledash.app/docs/plans.md)): Price and trial.",
    );
    expect(withPages).toContain("[Everything in one file](https://simpledash.app/llms-full.txt)");
    expect(text).not.toContain("## Glossary");
  });
});
