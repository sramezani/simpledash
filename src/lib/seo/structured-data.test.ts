import { describe, expect, it } from "vitest";
import { breadcrumbList, contentArticle, jsonLd, softwareApplication } from "./structured-data";

describe("softwareApplication", () => {
  it("lists the plan's prices from plans.ts, in dollars", () => {
    const data = softwareApplication("https://simpledash.app");
    expect(data["@type"]).toBe("SoftwareApplication");
    expect(data.applicationCategory).toBe("BusinessApplication");
    expect(
      data.offers.map((o) => [o.name, o.price, o.priceSpecification?.unitCode ?? null]),
    ).toEqual([
      ["SimpleDash, monthly", "4.9", "MON"],
      ["SimpleDash, yearly", "49", "ANN"],
    ]);
    expect(data.isAccessibleForFree).toBe(false);
    expect(data.offers.every((o) => o.priceCurrency === "USD")).toBe(true);
  });

  it("says which SimpleDash it is: the GA4 dashboard, with our pages elsewhere", () => {
    const data = softwareApplication("https://simpledash.app");
    expect(data.description).toMatch(/^SimpleDash is a simple dashboard for Google Analytics 4/);
    expect(data.sameAs).toContain("https://github.com/sramezani/simpledash");
    expect(data.publisher).toMatchObject({ "@type": "Organization", name: "SimpleDash" });
  });

  it("escapes < so it can't close the script tag", () => {
    expect(jsonLd({ x: "</script>" })).toBe('{"x":"\\u003c/script>"}');
  });
});

describe("contentArticle", () => {
  it("describes a docs page as a technical article with its date", () => {
    const data = contentArticle({
      appUrl: "https://simpledash.app",
      url: "/docs/plans",
      title: "Plans",
      description: "Price and trial.",
      updated: "2026-10-15",
      technical: true,
    });
    expect(data).toMatchObject({
      "@type": "TechArticle",
      headline: "Plans",
      url: "https://simpledash.app/docs/plans",
      dateModified: "2026-10-15",
      publisher: { name: "SimpleDash" },
    });
    expect(
      contentArticle({
        ...data,
        appUrl: "",
        url: "/g",
        updated: "",
        technical: false,
        title: "",
        description: "",
      })["@type"],
    ).toBe("Article");
  });
});

describe("breadcrumbList", () => {
  it("starts at home and numbers each step", () => {
    const data = breadcrumbList("https://simpledash.app", [
      { name: "Guides", url: "/guides" },
      { name: "AI traffic", url: "/guides/ga4-ai-traffic" },
    ]);
    expect(data.itemListElement.map((i) => [i.position, i.name, i.item])).toEqual([
      [1, "SimpleDash", "https://simpledash.app/"],
      [2, "Guides", "https://simpledash.app/guides"],
      [3, "AI traffic", "https://simpledash.app/guides/ga4-ai-traffic"],
    ]);
  });
});
