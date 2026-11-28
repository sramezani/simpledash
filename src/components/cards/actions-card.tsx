"use client";

import { ChevronRightIcon, DownloadIcon, MousePointerClickIcon, StarIcon } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { Delta } from "@/components/shared/delta";
import { EmptyState } from "@/components/shared/empty-state";
import type { PickState } from "@/components/shared/event-choices";
import { EventIcon } from "@/components/shared/event-icon";
import { HelpTip } from "@/components/shared/help-tip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cardById } from "@/config/cards";
import { pointLabel } from "@/lib/charts/series";
import { csvFilename } from "@/lib/csv";
import { formatNumber } from "@/lib/format";
import type { EventDetail } from "@/lib/ga4/event-detail";
import type { EventRow, EventSection } from "@/lib/ga4/event-rows";
import type { Granularity } from "@/lib/ga4/ranges";
import { cn } from "@/lib/utils";
import { listCsv } from "./list-csv";
import type { ListExport } from "./list-card";

const HELP = "https://support.google.com/analytics/answer/9216061";

type PickAction = (state: PickState, formData: FormData) => Promise<PickState>;
export type DetailWithGranularity = EventDetail & { granularity: Granularity };

type ActionsCardProps = {
  sections: EventSection[];
  /** "vs the previous 7 days", for screen readers. */
  versus: string;
  /** Where one event's detail comes from: /api/events?site=…&range=…, or sample details. */
  detail: { endpoint: string } | { sample: Record<string, DetailWithGranularity> } | null;
  /** "Use as signup" and "Use as sale" in the detail panel (the owner's dashboard only). */
  useAs?: { signup: PickAction; sale: PickAction };
  /** False when GA4 had more events than were read: the card says so. */
  complete: boolean;
  exportInfo: ListExport;
  dimmed?: boolean;
};

/**
 * Actions (docs/SPEC.md section 11.9): every event Google Analytics recorded, in plain
 * words and grouped (the signup and sale first, then key events, what people did, the
 * site's own events, and GA4's automatic ones behind a switch). Each row opens the event:
 * per day, its pages and sources, its own breakdown, and "Use as signup / sale".
 */
export function ActionsCard({
  sections,
  versus,
  detail,
  useAs,
  complete,
  exportInfo,
  dimmed,
}: ActionsCardProps) {
  const card = cardById.actions;
  const [open, setOpen] = useState<EventRow | null>(null);
  const visible = sections.filter((s) => s.id !== "automatic");
  const automatic = sections.find((s) => s.id === "automatic");
  const all = sections.flatMap((s) => s.rows);

  function download() {
    const csv = listCsv(
      "Action",
      ["Count", "People", "Count in the previous period"],
      all.map((r) => ({
        key: r.name,
        label: r.label,
        sublabel: r.name,
        values: [r.count, r.people, r.previous],
      })),
      "Google Analytics event",
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = csvFilename(exportInfo.site, "actions", exportInfo.start, exportInfo.end);
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      id="actions"
      aria-labelledby="actions-title"
      className="@container flex min-w-0 flex-col rounded-2xl border bg-card text-card-foreground shadow-xs md:col-span-2"
    >
      <div
        className={cn(
          "flex flex-col gap-1 px-3 pt-3 pb-2 @sm:px-4 @sm:pt-4",
          dimmed && "opacity-55 grayscale",
        )}
      >
        <div className="flex min-h-8 items-center gap-1.5 px-1">
          <h2 id="actions-title" className="text-sm font-semibold">
            {card.title}
          </h2>
          <HelpTip id="actions" label={card.title}>
            {card.help}
          </HelpTip>
          {all.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={download}
              className="ml-auto h-8 gap-1.5 px-2 text-xs text-muted-foreground pointer-coarse:h-11"
            >
              <DownloadIcon className="size-3.5" aria-hidden="true" />
              CSV
              <span className="sr-only">: download every action</span>
            </Button>
          ) : null}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={MousePointerClickIcon}
            title="Only page views so far."
            className="min-h-40 px-1"
          >
            Turn on Enhanced Measurement in Google Analytics to count downloads, outbound clicks,
            forms and scrolling, with no code.{" "}
            <a
              href={HELP}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              How to turn it on
            </a>
          </EmptyState>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="grid grid-cols-[minmax(0,1fr)_3.25rem_4.5rem] gap-2 px-2 pt-1 text-xs font-medium text-muted-foreground @sm:grid-cols-[minmax(0,1fr)_4rem_5.5rem] @xl:grid-cols-[minmax(0,1fr)_5rem_7rem_8rem]"
            >
              <span />
              <span className="text-right">Count</span>
              <span className="hidden text-right @xl:block">People</span>
              <span className="text-right">vs before</span>
            </div>
            {visible.map((section) => (
              <Section key={section.id} section={section} versus={versus} onOpen={setOpen} />
            ))}
          </>
        )}

        {automatic ? (
          <details className="group/auto mt-1 rounded-lg">
            <summary className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:h-11 [&::-webkit-details-marker]:hidden">
              <ChevronRightIcon
                className="size-3.5 transition-transform duration-150 group-open/auto:rotate-90"
                aria-hidden="true"
              />
              <span className="group-open/auto:hidden">
                Show automatic events ({automatic.rows.length})
              </span>
              <span className="hidden group-open/auto:inline">Hide automatic events</span>
            </summary>
            <p className="px-2 pb-1 text-xs text-pretty text-muted-foreground">
              Google Analytics counts these on every site. They are behind your visitors and page
              views.
            </p>
            <Section section={automatic} versus={versus} onOpen={setOpen} titled={false} />
          </details>
        ) : null}

        {!complete ? (
          <p className="px-2 pt-1 text-xs text-muted-foreground">
            Google Analytics has more events than are shown: these are the busiest.
          </p>
        ) : null}
      </div>
      <EventDialog
        row={open}
        onClose={() => setOpen(null)}
        detail={detail}
        useAs={useAs}
        versus={versus}
      />
    </section>
  );
}

function Section({
  section,
  versus,
  onOpen,
  titled = true,
}: {
  section: EventSection;
  versus: string;
  onOpen: (row: EventRow) => void;
  titled?: boolean;
}) {
  return (
    <div role="group" aria-label={section.title} className="flex flex-col gap-0.5 pt-2">
      {titled ? (
        <p className="px-2 pb-0.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {section.title}
        </p>
      ) : null}
      <ul className="flex flex-col gap-0.5">
        {section.rows.map((row) => (
          <li key={row.name}>
            <Row row={row} versus={versus} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  row,
  versus,
  onOpen,
}: {
  row: EventRow;
  versus: string;
  onOpen: (row: EventRow) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(row)}
      className="grid w-full grid-cols-[minmax(0,1fr)_3.25rem_4.5rem] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors duration-100 ease-out outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring @sm:grid-cols-[minmax(0,1fr)_4rem_5.5rem] @xl:grid-cols-[minmax(0,1fr)_5rem_7rem_8rem]"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            "hidden size-7 shrink-0 items-center justify-center rounded-md @sm:flex",
            row.role ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
          )}
        >
          <EventIcon name={row.icon} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="min-w-0 break-words @sm:truncate">{row.label}</span>
            {row.role ? (
              <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-px text-xs leading-4 font-medium text-primary">
                {row.role === "signup" ? "Signup" : "Sale"}
              </span>
            ) : null}
            {row.key ? (
              <StarIcon
                className="size-3 shrink-0 fill-current text-warning"
                aria-label="Key event"
              />
            ) : null}
          </span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {row.name}
            <span className="hidden @sm:inline @xl:hidden">
              {" "}
              · {formatNumber(row.people)} {row.people === 1 ? "person" : "people"}
            </span>
          </span>
        </span>
      </span>
      <span className="text-right font-medium tabular-nums">{formatNumber(row.count)}</span>
      <span className="hidden text-right text-muted-foreground tabular-nums @xl:block">
        {formatNumber(row.people)}
        {row.share !== null ? <span className="text-xs"> · {row.share}%</span> : null}
      </span>
      <span className="flex justify-end text-right">
        <Change row={row} versus={versus} />
      </span>
    </button>
  );
}

function Change({ row, versus }: { row: EventRow; versus: string }) {
  if (row.trend === "stopped") {
    return (
      <span className="text-xs font-medium text-warning">
        None now<span className="hidden @xl:inline"> · {formatNumber(row.previous)} before</span>
      </span>
    );
  }
  if (row.trend === "new") return <span className="text-xs font-medium text-positive">New</span>;
  return <Delta change={row.change} missing="—" versus={versus} size="compact" />;
}

type Load =
  { state: "loading" } | { state: "error" } | { state: "ready"; detail: DetailWithGranularity };

function EventDialog({
  row,
  onClose,
  detail,
  useAs,
  versus,
}: {
  row: EventRow | null;
  onClose: () => void;
  detail: ActionsCardProps["detail"];
  useAs?: ActionsCardProps["useAs"];
  versus: string;
}) {
  const name = row?.name ?? null;
  const endpoint = detail && "endpoint" in detail ? detail.endpoint : null;
  const [fetched, setFetched] = useState<{
    name: string;
    result: DetailWithGranularity | "error";
  } | null>(null);

  useEffect(() => {
    if (!name || !endpoint) return;
    let cancelled = false;
    fetch(`${endpoint}&event=${encodeURIComponent(name)}`)
      .then((res) => (res.ok ? (res.json() as Promise<DetailWithGranularity>) : Promise.reject()))
      .then((result) => !cancelled && setFetched({ name, result }))
      .catch(() => !cancelled && setFetched({ name, result: "error" }));
    return () => {
      cancelled = true;
    };
  }, [name, endpoint]);

  let load: Load = { state: "error" };
  if (name && detail && "sample" in detail) {
    const found = detail.sample[name];
    load = found ? { state: "ready", detail: found } : { state: "error" };
  } else if (name && endpoint) {
    load =
      fetched?.name !== name
        ? { state: "loading" }
        : fetched.result === "error"
          ? { state: "error" }
          : { state: "ready", detail: fetched.result };
  }

  return (
    <Dialog open={row !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden rounded-2xl p-0 shadow-lg sm:max-w-2xl">
        {row ? (
          <>
            <div className="flex items-start gap-3 border-b px-5 py-4 pr-12">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <EventIcon name={row.icon} className="size-4" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  {row.label}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  <span className="font-mono">{row.name}</span>
                  {load.state === "ready" && load.detail.about ? ` · ${load.detail.about}` : ""}
                </DialogDescription>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <p className="text-2xl font-semibold tracking-tight tabular-nums">
                  {formatNumber(row.count)}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    {row.count === 1 ? "time" : "times"} by {formatNumber(row.people)}{" "}
                    {row.people === 1 ? "person" : "people"}
                  </span>
                </p>
                <span className="text-sm">
                  {row.trend === "stopped" ? (
                    <span className="font-medium text-warning">
                      None this period, {formatNumber(row.previous)} the period before
                    </span>
                  ) : row.trend === "new" ? (
                    <span className="font-medium text-positive">New: none the period before</span>
                  ) : (
                    <Delta change={row.change} missing="No comparison" versus={versus} />
                  )}
                </span>
              </div>
              {load.state === "loading" ? (
                <div className="mt-4 flex flex-col gap-3" aria-busy="true">
                  <div className="h-24 animate-pulse rounded-lg bg-muted" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="h-40 animate-pulse rounded-lg bg-muted" />
                    <div className="h-40 animate-pulse rounded-lg bg-muted" />
                  </div>
                </div>
              ) : load.state === "error" ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Google Analytics didn&apos;t answer for this event right now. Try again in a
                  minute.
                </p>
              ) : (
                <Detail detail={load.detail} />
              )}
            </div>
            {useAs && row.role === null ? (
              <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3">
                <UseAs label="Use as signup" event={row.name} action={useAs.signup} />
                <UseAs label="Use as sale" event={row.name} action={useAs.sale} />
                <p className="text-xs text-muted-foreground">
                  Counts it as your signups or sales on the dashboard.
                </p>
              </div>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Detail({ detail }: { detail: DetailWithGranularity }) {
  const max = Math.max(1, ...detail.points.map((p) => p.count));
  return (
    <div className="mt-4 flex flex-col gap-5">
      {detail.points.length > 1 ? (
        <figure className="flex flex-col gap-1.5">
          <figcaption className="text-xs font-medium text-muted-foreground">
            Per{" "}
            {detail.granularity === "dateHour"
              ? "hour"
              : detail.granularity === "yearMonth"
                ? "month"
                : "day"}
          </figcaption>
          <div
            className="flex h-24 items-end gap-px"
            role="img"
            aria-label={`${detail.label} over time`}
          >
            {detail.points.map((p) => (
              <div
                key={p.key}
                title={`${pointLabel(p.key, detail.granularity)}: ${formatNumber(p.count)}`}
                style={{ height: p.count > 0 ? `${Math.max((p.count / max) * 100, 4)}%` : "1px" }}
                className={cn(
                  "min-w-0 flex-1 rounded-t-sm",
                  p.count > 0 ? "bg-chart-1/70" : "bg-border",
                )}
              />
            ))}
          </div>
        </figure>
      ) : null}
      {detail.pair ? (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm">
          {formatNumber(detail.pair.fromPeople)}{" "}
          {detail.pair.fromPeople === 1 ? "person" : "people"} {detail.pair.fromLabel.toLowerCase()}
          , and {formatNumber(detail.pair.toPeople)} {detail.pair.toLabel.toLowerCase()} in the same
          period.
        </p>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <MiniList
          title="Where it happened"
          rows={detail.pages.map((p) => ({ key: p.path, label: p.path, value: p.count }))}
          mono
        />
        <MiniList
          title="Where those visits came from"
          rows={detail.sources.map((s) => ({ key: s.source, label: s.label, value: s.count }))}
        />
      </div>
      {detail.extra ? (
        <MiniList
          title={detail.extra.title}
          rows={detail.extra.rows.map((r) => ({ key: r.value, label: r.value, value: r.count }))}
        />
      ) : null}
    </div>
  );
}

function MiniList({
  title,
  rows,
  mono,
}: {
  title: string;
  rows: { key: string; label: string; value: number }[];
  mono?: boolean;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing recorded.</p>
      ) : (
        <ol className="flex flex-col gap-0.5">
          {rows.map((r) => (
            <li
              key={r.key}
              className="relative flex h-8 items-center gap-2 rounded-md px-2 text-sm"
            >
              <span
                aria-hidden="true"
                style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }}
                className="absolute inset-y-0 left-0 rounded-md bg-chart-1/12"
              />
              <span
                className={cn("relative min-w-0 flex-1 truncate", mono && "font-mono text-xs")}
                title={r.label}
              >
                {r.label}
              </span>
              <span className="relative tabular-nums">{formatNumber(r.value)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function UseAs({ label, event, action }: { label: string; event: string; action: PickAction }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="event" value={event} />
      <Button
        type="submit"
        variant="outline"
        className="h-9 pointer-coarse:h-11"
        disabled={pending || state?.saved}
      >
        {state?.saved ? "Saved" : pending ? "Saving…" : label}
      </Button>
      {state?.error ? (
        <span role="alert" className="text-xs text-destructive">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}
