import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contentRedirects, nextRedirects } from "./redirects";

/** The MDX file behind a content address, e.g. /docs/plans → content/docs/plans.mdx. */
function contentFile(url: string): string {
  const [, section, ...rest] = url.split("/");
  const slug = rest.length === 0 ? "index" : rest.join("/");
  return join(process.cwd(), "content", section!, `${slug}.mdx`);
}

describe("contentRedirects", () => {
  it("only moves addresses whose page is gone", () => {
    for (const { from } of contentRedirects) {
      expect(existsSync(contentFile(from)), `${from} still has a page`).toBe(false);
    }
  });

  it("points at pages that exist, with no chains or loops", () => {
    const sources = new Set<string>(contentRedirects.map((r) => r.from));
    for (const { from, to } of contentRedirects) {
      expect(existsSync(contentFile(to)), `${from} → ${to}: no such page`).toBe(true);
      expect(sources.has(to), `${from} → ${to} is a chain`).toBe(false);
    }
    expect(sources.size, "an address is listed twice").toBe(contentRedirects.length);
  });

  it("sends 301 for the page and its Markdown copy", () => {
    const rules = nextRedirects();
    expect(rules).toContainEqual({
      source: "/docs/revenue",
      destination: "/docs/what-brings-customers",
      statusCode: 301,
    });
    expect(rules).toContainEqual({
      source: "/docs/revenue.md",
      destination: "/docs/what-brings-customers.md",
      statusCode: 301,
    });
    expect(rules.every((r) => r.statusCode === 301)).toBe(true);
  });
});
