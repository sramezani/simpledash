"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { EventChoices, type ChoiceEvent, type PickState } from "@/components/shared/event-choices";
import { Notice } from "@/components/shared/notice";
import { SegmentedRadio } from "@/components/shared/segmented-radio";
import { Button } from "@/components/ui/button";
import { eventInfo } from "@/config/events";

type PickAction = (state: PickState, formData: FormData) => Promise<PickState>;

const pageField =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 font-mono text-sm transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 pointer-coarse:h-11";

/**
 * "Which event means a signup?" and "What counts as a sale?" (docs/SPEC.md sections 11.2 and
 * 28.3), on the dashboard (in a small panel) and in a site's settings. Any event GA4
 * recorded can be picked, not only key events; a sale can also be views of a thank-you page.
 */
export function GoalPicker({
  kind,
  events,
  current,
  action,
  layout = "panel",
}: {
  kind: "signup" | "sale";
  /** The last 30 days' events, or null when Google couldn't be asked. */
  events: ChoiceEvent[] | null;
  current: { event: string | null; page?: string | null };
  action: PickAction;
  /** `panel`: in the dashboard's popover (closes after a save). `section`: in Settings. */
  layout?: "panel" | "section";
}) {
  const id = useId();
  const [state, formAction, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  const initial = current.page
    ? "page"
    : current.event
      ? "event"
      : layout === "section"
        ? "none"
        : "event";
  const [choice, setChoice] = useState(initial);

  useEffect(() => {
    if (state?.saved && layout === "panel")
      form.current?.closest<HTMLElement>("[popover]")?.hidePopover();
  }, [state, layout]);

  const chosenLabel = current.event ? eventInfo(current.event).label : null;
  return (
    <form
      ref={form}
      action={formAction}
      onChange={(e) => {
        const target = e.target;
        if (target instanceof HTMLInputElement && target.name === "kind") setChoice(target.value);
      }}
      className="flex flex-col gap-3"
    >
      {layout === "panel" ? (
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium">
            {kind === "signup" ? "Which event means a signup?" : "What counts as a sale?"}
          </p>
          {current.event || current.page ? (
            <p className="text-xs text-muted-foreground">
              Now:{" "}
              {current.page ? (
                <span className="font-mono">views of {current.page}</span>
              ) : (
                chosenLabel
              )}
              {current.event ? <span className="font-mono"> ({current.event})</span> : null}
            </p>
          ) : null}
        </div>
      ) : null}

      {kind === "sale" ? (
        <SegmentedRadio
          name="kind"
          label="What counts as a sale"
          defaultValue={initial}
          options={[
            ...(layout === "section" ? [{ value: "none", label: "Nothing yet" }] : []),
            { value: "event", label: "An event" },
            { value: "page", label: "Views of a page" },
          ]}
          className="self-start"
        />
      ) : (
        <input type="hidden" name="kind" value="event" />
      )}

      {choice === "event" ? (
        <>
          {events === null ? (
            <p className="text-xs text-pretty text-warning">
              Couldn&apos;t load your events from Google right now. You can still type the
              event&apos;s name.
            </p>
          ) : null}
          <EventChoices kind={kind} events={events ?? []} current={current.event} />
        </>
      ) : choice === "page" ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-page`} className="text-xs text-muted-foreground">
            The page people see after paying, like a thank-you page
          </label>
          <input
            id={`${id}-page`}
            name="page"
            defaultValue={current.page ?? ""}
            placeholder="/thank-you"
            autoComplete="off"
            spellCheck={false}
            className={pageField}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Sales won&apos;t be counted. What brings customers shows signups only.
        </p>
      )}

      {state?.error ? (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.saved && layout === "section" ? <Notice title="Saved." /> : null}
      <Button
        type="submit"
        variant={current.event || current.page ? "outline" : "default"}
        className="h-9 self-start pointer-coarse:h-11"
        disabled={pending}
      >
        {pending ? "Saving…" : current.event || current.page ? "Save" : "Use this"}
      </Button>
    </form>
  );
}
