import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/ga4/ranges";
import {
  closeToPageOne,
  competingPages,
  losingBlocks,
  losingPages,
  movers,
  queryPageRows,
  type QueryPage,
} from "./opportunities";

const D = "example.com";
const url = (path: string) => `https://example.com${path}`;
const qp = (
  query: string,
  path: string,
  clicks: number,
  impressions: number,
  position: number,
): QueryPage => ({
  query,
  page: url(path),
  clicks,
  impressions,
  position,
});

describe("closeToPageOne", () => {
  it("keeps positions 4 to 20 seen enough, most seen first", () => {
    const rows = [
      qp("top", "/", 90, 1000, 1.5),
      qp("near", "/a", 3, 400, 9.2),
      qp("nearer", "/b", 8, 200, 4.1),
      qp("rare", "/c", 0, 5, 12),
      qp("far", "/d", 0, 900, 35),
    ];
    expect(closeToPageOne(rows, D, 10)).toEqual([
      { search: "near", page: "/a", seen: 400, clicks: 3, clickRatePercent: 0.8, position: 9.2 },
      { search: "nearer", page: "/b", seen: 200, clicks: 8, clickRatePercent: 4, position: 4.1 },
    ]);
  });
});

describe("competingPages", () => {
  it("finds searches where two pages each get a real share", () => {
    const rows = [
      qp("ga4 dashboard", "/", 5, 300, 7),
      qp("ga4 dashboard", "/guides/ga4", 2, 200, 9),
      qp("ga4 dashboard", "/blog/x", 0, 10, 40),
      qp("solo", "/a", 4, 500, 3),
    ];
    const found = competingPages(rows, D, 10);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ search: "ga4 dashboard", seen: 510, clicks: 7 });
    expect(found[0]!.pages.map((p) => p.page)).toEqual(["/", "/guides/ga4"]);
  });
});

describe("movers", () => {
  it("adds up clicks per search and page, and keeps moves of 3 or more", () => {
    const now = {
      queries: [qp("a", "/x", 10, 100, 3), qp("a", "/y", 5, 50, 4), qp("b", "/x", 1, 10, 5)],
      pages: [
        { page: url("/x"), clicks: 11, impressions: 110, position: 3 },
        { page: url("/y"), clicks: 5, impressions: 50, position: 4 },
      ],
    };
    const before = {
      queries: [qp("a", "/x", 4, 80, 3), qp("b", "/x", 6, 40, 5)],
      pages: [{ page: url("/x"), clicks: 10, impressions: 120, position: 3 }],
    };
    const m = movers(now, before, D, 5);
    expect(m.searches.rising).toEqual([
      { search: "a", clicksNow: 15, clicksBefore: 4, change: 11 },
    ]);
    expect(m.searches.falling).toEqual([
      { search: "b", clicksNow: 1, clicksBefore: 6, change: -5 },
    ]);
    expect(m.pages.rising).toEqual([{ page: "/y", clicksNow: 5, clicksBefore: 0, change: 5 }]);
    expect(m.pages.falling).toEqual([]);
  });
});

describe("losingPages", () => {
  it("builds four 28-day blocks and keeps pages that fell in each", () => {
    const blocks = losingBlocks("2026-11-25", addDays);
    expect(blocks[3]).toEqual({ start: "2026-10-29", end: "2026-11-25" });
    expect(blocks[0]).toEqual({ start: "2026-08-06", end: "2026-09-02" });
    const page = (path: string, clicks: number) => ({
      page: url(path),
      clicks,
      impressions: 0,
      position: 0,
    });
    const found = losingPages(
      blocks.map((b, i) => ({
        ...b,
        pages: [
          page("/down", [40, 30, 22, 10][i]!),
          page("/bumpy", [40, 45, 20, 10][i]!),
          page("/small", [10, 8, 5, 1][i]!),
        ],
      })),
      D,
      10,
    );
    expect(found.map((p) => p.page)).toEqual(["/down"]);
    expect(found[0]!.lost).toBe(30);
    expect(found[0]!.clicks[0]).toEqual({ from: "2026-08-06", to: "2026-09-02", clicks: 40 });
  });
});

describe("queryPageRows", () => {
  it("reads Search Console's rows", () => {
    expect(
      queryPageRows({ rows: [{ keys: ["q", url("/")], clicks: 1, impressions: 2, position: 3 }] }),
    ).toEqual([{ query: "q", page: url("/"), clicks: 1, impressions: 2, position: 3 }]);
  });
});
