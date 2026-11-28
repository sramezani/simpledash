"use client";

import { StarIcon } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { suggestedFor, type EventIcon as EventIconName } from "@/config/events";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EventIcon } from "./event-icon";
import { SearchInput } from "./search-input";

/** What a server action that saves a picked event answers. */
export type PickState = { error?: string; saved?: boolean } | null;

export type ChoiceEvent = {
  name: string;
  label: string;
  icon: EventIconName;
  /** Times in the last 30 days. */
  count: number;
  key: boolean;
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 font-mono text-sm transition-[border-color,box-shadow] duration-150 outline-none placeholder:font-sans placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 pointer-coarse:h-11";

/**
 * The list of events to pick a signup or a sale from (docs/SPEC.md section 11.2): every event
 * GA4 recorded in the last 30 days, not only key events, with its plain name, its GA4 name
 * and how often it happened. Names that look like a signup or sale come first, as a hint.
 * Native radios, so it works from the keyboard and in a plain form (`name="event"`), plus
 * "Not in the list?" for an event that hasn't happened yet (`name="customEvent"`).
 */
export function EventChoices({
  kind,
  events,
  current,
  name = "event",
  className,
}: {
  kind: "signup" | "sale";
  events: ChoiceEvent[];
  current: string | null;
  /** The radios' form field. */
  name?: string;
  className?: string;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const ordered = useMemo(() => {
    const hinted = events.filter((e) => suggestedFor(kind, e.name));
    const rest = events.filter((e) => !suggestedFor(kind, e.name));
    return { hinted, rest };
  }, [events, kind]);
  const matches = (e: ChoiceEvent) =>
    !deferred ||
    e.name.toLowerCase().includes(deferred) ||
    e.label.toLowerCase().includes(deferred);
  const hinted = ordered.hinted.filter(matches);
  const rest = ordered.rest.filter(matches);
  const known = current !== null && events.some((e) => e.name === current);

  const group = (title: string, list: ChoiceEvent[]) =>
    list.length === 0 ? null : (
      <div role="group" aria-label={title} className="flex flex-col gap-0.5">
        <p className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{title}</p>
        {list.map((e) => (
          <label
            key={e.name}
            className="group/choice relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors duration-100 hover:bg-muted has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={name}
              value={e.name}
              defaultChecked={e.name === current}
              className="peer sr-only"
            />
            <EventIcon
              name={e.icon}
              className="text-muted-foreground group-has-checked/choice:text-primary"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-1.5 truncate text-sm">
                {e.label}
                {e.key ? (
                  <StarIcon
                    className="size-3 shrink-0 fill-current text-warning"
                    aria-label="Key event"
                  />
                ) : null}
              </span>
              <span className="truncate font-mono text-xs text-muted-foreground">{e.name}</span>
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatNumber(e.count)}
              <span className="sr-only"> times in the last 30 days</span>
            </span>
            <span
              aria-hidden="true"
              className="size-4 shrink-0 rounded-full border-2 border-input transition-colors group-has-checked/choice:border-[5px] group-has-checked/choice:border-primary"
            />
          </label>
        ))}
      </div>
    );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {events.length > 6 ? (
        <SearchInput
          id={`${id}-search`}
          label="Search your events"
          value={query}
          onChange={setQuery}
          placeholder="Search your events…"
        />
      ) : null}
      {events.length > 0 ? (
        <div className="-mx-1 max-h-64 overflow-y-auto overscroll-contain px-1">
          {group(
            kind === "signup"
              ? "Looks like a signup, from its name"
              : "Looks like a sale, from its name",
            hinted,
          )}
          {group(hinted.length ? "Other events" : "Your events", rest)}
          {hinted.length + rest.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No event matches.</p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          Google Analytics hasn&apos;t recorded any events besides page views in the last 30 days.
        </p>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-custom`} className="text-xs text-muted-foreground">
          Not in the list? Type its exact name in Google Analytics
        </label>
        <input
          id={`${id}-custom`}
          name="customEvent"
          defaultValue={current && !known ? current : ""}
          placeholder="e.g. trial_started"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          className={inputClass}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Numbers are the last 30 days.{" "}
        <StarIcon
          className="inline size-3 fill-current align-[-1px] text-warning"
          aria-hidden="true"
        />{" "}
        marks a key event in Google Analytics.
      </p>
    </div>
  );
}
