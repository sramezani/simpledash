import { eventInfo } from "@/config/events";
import { pairFact, type PairFact } from "./event-rows";
import type { Payloads } from "./reports";

/**
 * One event's detail panel (docs/SPEC.md section 11.9): its times and people, per day, the
 * pages and sources, its own breakdown and the event it leads to. Built from cached reports;
 * pure, so it is tested. Sent to the browser as JSON by /api/events.
 */
export type EventDetail = {
  name: string;
  label: string;
  about: string | null;
  count: number;
  previous: number;
  people: number;
  /** One point per hour, day or month, like the visitors chart. */
  points: { key: string; count: number }[];
  pages: { path: string; count: number; people: number }[];
  sources: { source: string; label: string; count: number }[];
  extra: { title: string; rows: { value: string; count: number }[] } | null;
  /** "44 started a form, 12 sent one", with the second event's label. */
  pair: (PairFact & { toLabel: string; fromLabel: string }) | null;
  /** The reports that couldn't be read (Google didn't answer): the panel says so. */
  missing: boolean;
};

export function eventDetail(
  name: string,
  reports: {
    actions: Payloads["actions"] | null;
    days: Payloads["event_days"] | null;
    pages: Payloads["event_pages"] | null;
    sources: Payloads["event_sources"] | null;
    extra: Payloads["event_extra"] | null;
  },
): EventDetail {
  const info = eventInfo(name);
  const { actions } = reports;
  const pair = actions ? pairFact(actions, name) : null;
  return {
    name,
    label: info.label,
    about: info.about,
    count: actions?.current[name] ?? 0,
    previous: actions?.previous[name] ?? 0,
    people: actions?.people[name] ?? 0,
    points: reports.days?.points ?? [],
    pages: (reports.pages?.rows ?? []).slice(0, 10),
    sources: (reports.sources?.rows ?? []).slice(0, 10),
    extra:
      info.detail && reports.extra && reports.extra.rows.length > 0
        ? { title: info.detail.title, rows: reports.extra.rows.slice(0, 10) }
        : null,
    pair: pair ? { ...pair, fromLabel: info.label, toLabel: eventInfo(pair.to).label } : null,
    missing: !reports.days || !reports.pages || !reports.sources || !actions,
  };
}
