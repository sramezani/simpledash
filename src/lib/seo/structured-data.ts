import { currency, plan, taxIncluded } from "@/config/plans";
import { brand } from "@/config/theme";

/**
 * SoftwareApplication JSON-LD for the landing page (docs/SPEC.md section 17).
 * Offers come from plans.ts: the plan monthly and yearly, after a free trial.
 */
export function softwareApplication(appUrl: string) {
  const offer = (price: number, name: string, unitCode?: "MON" | "ANN") => ({
    "@type": "Offer",
    name,
    price: String(price),
    priceCurrency: currency,
    url: `${appUrl}/#pricing`,
    ...(unitCode
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: String(price),
            priceCurrency: currency,
            unitCode,
            valueAddedTaxIncluded: taxIncluded,
          },
        }
      : {}),
  });
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: brand.name,
    alternateName: brand.alternateName,
    description: brand.summary,
    url: appUrl,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Google Analytics 4 dashboard",
    operatingSystem: "Web",
    isAccessibleForFree: false,
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
    sameAs: [...brand.profiles],
    publisher: organization(appUrl),
    creator: maker(),
    offers: [
      offer(plan.prices.month, `${plan.name}, monthly`, "MON"),
      offer(plan.prices.year, `${plan.name}, yearly`, "ANN"),
    ],
  };
}

/** Who makes SimpleDash, with our pages elsewhere, so the name can't be mixed up. */
export function organization(appUrl: string) {
  return {
    "@type": "Organization",
    name: brand.name,
    url: appUrl,
    logo: `${appUrl}/icon`,
    email: brand.supportEmail,
    sameAs: [...brand.profiles],
  };
}

/** The person who makes SimpleDash and writes its pages: Sia, with a link to Sia's X profile. */
export function maker() {
  return { "@type": "Person", name: brand.makerName, url: brand.makerUrl } as const;
}

/** A docs page or guide as schema.org JSON-LD (docs/SPEC.md section 30), written by Sia. */
export function contentArticle(input: {
  appUrl: string;
  url: string;
  title: string;
  description: string;
  updated: string;
  /** Docs pages are technical articles; guides, glossary and comparisons are articles. */
  technical: boolean;
}) {
  const publisher = organization(input.appUrl);
  return {
    "@context": "https://schema.org",
    "@type": input.technical ? "TechArticle" : "Article",
    headline: input.title,
    description: input.description,
    url: `${input.appUrl}${input.url}`,
    mainEntityOfPage: `${input.appUrl}${input.url}`,
    dateModified: input.updated,
    inLanguage: "en",
    author: maker(),
    publisher,
  };
}

/** Breadcrumbs as schema.org JSON-LD: home, then each step down to the page. */
export function breadcrumbList(appUrl: string, items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: brand.name, url: "/" }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${appUrl}${item.url}`,
    })),
  };
}

/** JSON for a <script> tag: `<` is escaped so the text can't close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
