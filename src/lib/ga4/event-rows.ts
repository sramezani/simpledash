import { eventInfo, type EventGroup, type EventIcon } from "@/config/events";
import { percentChange } from "@/lib/format";
import type { Payloads } from "./reports";

/**
 * The Actions card's rows and the event picker's list (docs/SPEC.md section 11.9), from the
 * `actions` report. Pure, so it is tested. Counts only: nothing here says why a number moved.
 */

export type EventRow = {
  name: string;
  label: string;
  icon: EventIcon;
  group: EventGroup;
  /** Times this period, and the period before. */
  count: number;
  previous: number;
  /** People who did it this period (GA4's active users for the event). */
  people: number;
  /** People ÷ visitors, as a whole %, or null without visitors. */
  share: number | null;
  /** Whole-number % change, or null when there's no honest comparison. */
  change: number | null;
  /** "new": none the period before; "stopped": none now, some before (tracking may have broken). */
  trend: "new" | "stopped" | null;
  /** Marked as a key event in GA4. */
  key: boolean;
  /** The event the user chose as their signup or sale. */
  role: "signup" | "sale" | null;
};

export type EventSectionId = "goals" | "key" | "interaction" | "custom" | "automatic";
export type EventSection = { id: EventSectionId; title: string; rows: EventRow[] };

const TITLES: Record<EventSectionId, string> = {
  goals: "Your signups and sales",
  key: "Key events",
  interaction: "What people did",
  custom: "Your own events",
  automatic: "Counted automatically",
};

type Options = {
  signupEvent: string | null;
  saleEvent: string | null;
  /** This period's visitors, for each event's share. */
  visitors: number | null;
  /** False when the two periods can't be compared (today alone, a young property). */
  comparable: boolean;
};

function row(actions: Payloads["actions"], name: string, o: Options): EventRow {
  const info = eventInfo(name);
  const count = actions.current[name] ?? 0;
  const previous = actions.previous[name] ?? 0;
  const people = actions.people[name] ?? 0;
  const trend = !o.comparable
    ? null
    : count > 0 && previous === 0
      ? "new"
      : count === 0 && previous > 0
        ? "stopped"
        : null;
  return {
    name,
    label: info.label,
    icon: info.icon,
    group: info.group,
    count,
    previous,
    people,
    share: o.visitors && o.visitors > 0 ? Math.round((people / o.visitors) * 100) : null,
    change: o.comparable && previous > 0 ? percentChange(count, previous) : null,
    trend,
    key: actions.keyEvents.includes(name),
    role: name === o.signupEvent ? "signup" : name === o.saleEvent ? "sale" : null,
  };
}

const busiest = (a: EventRow, b: EventRow) =>
  b.count - a.count || b.previous - a.previous || a.label.localeCompare(b.label);

/** Every event of either period in sections, busiest first; empty sections are left out. */
export function eventSections(actions: Payloads["actions"], o: Options): EventSection[] {
  const names = new Set([...Object.keys(actions.current), ...Object.keys(actions.previous)]);
  // The chosen signup and sale always show, also with no row: GA4 sends none for zero.
  for (const chosen of [o.signupEvent, o.saleEvent]) if (chosen) names.add(chosen);
  const rows = [...names].filter(Boolean).map((name) => row(actions, name, o));
  const section = (r: EventRow): EventSectionId => {
    if (r.role) return "goals";
    if (r.group === "automatic") return "automatic";
    if (r.key) return "key";
    if (r.group === "custom") return "custom";
    return "interaction";
  };
  const order: EventSectionId[] = ["goals", "key", "interaction", "custom", "automatic"];
  return order
    .map((id) => {
      const inIt = rows.filter((r) => section(r) === id);
      // Signup before sale; everything else busiest first.
      inIt.sort(
        id === "goals"
          ? (a, b) => (a.role === "signup" ? -1 : b.role === "signup" ? 1 : 0)
          : busiest,
      );
      return { id, title: TITLES[id], rows: inIt };
    })
    .filter((s) => s.rows.length > 0);
}

/** "44 started a form, 12 sent one": the people behind an event and the one it leads to. */
export type PairFact = { from: string; to: string; fromPeople: number; toPeople: number };

export function pairFact(actions: Payloads["actions"], name: string): PairFact | null {
  const next = eventInfo(name).next;
  if (!next) return null;
  const fromPeople = actions.people[name] ?? 0;
  if (fromPeople === 0) return null;
  return { from: name, to: next, fromPeople, toPeople: actions.people[next] ?? 0 };
}

export type PickerEvent = {
  name: string;
  label: string;
  icon: EventIcon;
  /** Times in the period the list was read from (the last 30 days). */
  count: number;
  key: boolean;
};

/**
 * The events someone can pick as a signup or sale: every event GA4 recorded except the
 * automatic ones (a page view or a visit is never a signup), busiest first.
 */
export function pickerEvents(actions: Payloads["actions"]): PickerEvent[] {
  const names = new Set([...Object.keys(actions.current), ...actions.keyEvents]);
  return [...names]
    .map((name) => ({ name, info: eventInfo(name) }))
    .filter(({ name, info }) => name && info.group !== "automatic")
    .map(({ name, info }) => ({
      name,
      label: info.label,
      icon: info.icon,
      count: actions.current[name] ?? 0,
      key: actions.keyEvents.includes(name),
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
