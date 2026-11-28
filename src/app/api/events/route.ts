import { connection } from "next/server";
import { EVENT_NAME, eventInfo } from "@/config/events";
import { findOpenSite, getApiUser } from "@/lib/auth/session";
import { getAccess } from "@/lib/billing/billing";
import { hasAccess } from "@/lib/billing/plan";
import { loadReports } from "@/lib/ga4/data";
import { eventDetail } from "@/lib/ga4/event-detail";
import { parseRange } from "@/lib/ga4/ranges";
import type { ReportName } from "@/lib/ga4/reports";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * One event's detail for the Actions card (docs/SPEC.md section 11.9):
 * /api/events?site=<id>&range=7d&event=click. Only the signed-in user's own sites, from
 * the report cache (one Google call per event and range at most, then 30 minutes or more).
 */
export async function GET(request: Request) {
  await connection();
  const user = await getApiUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401, headers: noStore });
  const params = new URL(request.url).searchParams;
  const event = params.get("event") ?? "";
  if (!EVENT_NAME.test(event)) {
    return Response.json({ error: "Not an event name." }, { status: 400, headers: noStore });
  }
  const site = await findOpenSite(user.id, params.get("site"));
  if (!site || site.status !== "ok") {
    return Response.json({ error: "No site to show." }, { status: 409, headers: noStore });
  }
  if (!hasAccess(await getAccess(user.id))) {
    return Response.json({ error: "trial_ended" }, { status: 402, headers: noStore });
  }
  const range = parseRange(params.get("range"));
  const dimension = eventInfo(event).detail?.dimension ?? null;
  const names: ReportName[] = [
    "actions",
    "event_days",
    "event_pages",
    "event_sources",
    ...(dimension ? (["event_extra"] as const) : []),
  ];
  const result = await loadReports(site, range, names, {
    params: { detailEvent: event, detailDimension: dimension },
  });
  const r = result.reports;
  const detail = eventDetail(event, {
    actions: r.actions?.data ?? null,
    days: r.event_days?.data ?? null,
    pages: r.event_pages?.data ?? null,
    sources: r.event_sources?.data ?? null,
    extra: r.event_extra?.data ?? null,
  });
  return Response.json({ ...detail, granularity: result.window.granularity }, { headers: noStore });
}
