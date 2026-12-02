import { eventDetail } from "@/lib/ga4/event-detail";
import { sourceLabel } from "@/lib/ga4/labels";
import { addDays, type RangeWindow } from "@/lib/ga4/ranges";
import { sampleReports, wholeShares } from "./sample";

/**
 * Parts of the sample site that aren't reports (docs/SPEC.md section 12): what each event's
 * detail shows, and its chart notes. Used by the demo and the dev preview.
 */

/** Where the sample's events happen and come from, as shares that add up to 1. */
const PAGE_SHARES: [string, number][] = [
  ["/pricing", 0.4],
  ["/", 0.35],
  ["/blog/ga4-without-the-confusion", 0.25],
];
const SOURCE_SHARES: [string, number][] = [
  ["google", 0.45],
  ["(direct)", 0.25],
  ["news.ycombinator.com", 0.18],
  ["chatgpt.com", 0.12],
];
/** The events with a breakdown of their own: the values, as shares that add up to 1. */
const EXTRA_SHARES: Record<string, { dimension: string; shares: [string, number][] }> = {
  click: {
    dimension: "linkDomain",
    shares: [
      ["github.com", 0.5],
      ["x.com", 0.3],
      ["producthunt.com", 0.2],
    ],
  },
  file_download: {
    dimension: "fileName",
    shares: [
      ["/launch-checklist.pdf", 0.7],
      ["/brand-kit.zip", 0.3],
    ],
  },
  view_search_results: {
    dimension: "searchTerm",
    shares: [
      ["export", 0.5],
      ["pricing", 0.3],
      ["api", 0.2],
    ],
  },
};

/** Every event's detail panel on the sample site; its parts add up to the event's count. */
export function sampleEventDetails(window: RangeWindow) {
  const { actions, series } = sampleReports(window, ["actions", "series"]);
  const points = series.data.points;
  return Object.fromEntries(
    Object.entries(actions.data.current).map(([name, count]) => {
      const days = wholeShares(
        count,
        points.map((p) => p.visitors),
      );
      const pageCounts = wholeShares(
        count,
        PAGE_SHARES.map(([, share]) => share),
      );
      const pagePeople = wholeShares(
        actions.data.people[name] ?? 0,
        PAGE_SHARES.map(([, share]) => share),
      );
      const sourceCounts = wholeShares(
        count,
        SOURCE_SHARES.map(([, share]) => share),
      );
      const extra = EXTRA_SHARES[name];
      const extraCounts = extra
        ? wholeShares(
            count,
            extra.shares.map(([, share]) => share),
          )
        : [];
      const detail = eventDetail(name, {
        actions: actions.data,
        days: { points: points.map((p, i) => ({ key: p.key, count: days[i]! })) },
        pages: {
          rows: PAGE_SHARES.map(([path], i) => ({
            path,
            count: pageCounts[i]!,
            people: pagePeople[i]!,
          })),
        },
        sources: {
          rows: SOURCE_SHARES.map(([source], i) => ({
            source,
            label: sourceLabel(source),
            count: sourceCounts[i]!,
          })),
        },
        extra: extra
          ? {
              dimension: extra.dimension,
              rows: extra.shares.map(([value], i) => ({ value, count: extraCounts[i]! })),
            }
          : null,
      });
      return [name, { ...detail, granularity: window.granularity }];
    }),
  );
}

/** Two chart notes: the launch on the sample's spike (the 14th of a month), and a recent one. */
export function sampleNotes(window: RangeWindow): { id: string; day: string; text: string }[] {
  const { end } = window.current;
  let launch = end;
  while (!launch.endsWith("-14")) launch = addDays(launch, -1);
  return [
    { id: "sample-launch", day: launch, text: "Launched on Product Hunt" },
    { id: "sample-pricing", day: addDays(end, -3), text: "New pricing page" },
  ];
}
