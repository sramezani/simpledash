import "server-only";
import type { Site } from "@/lib/db/schema";
import { loadReports } from "./data";
import { pickerEvents, type PickerEvent } from "./event-rows";

/**
 * The events to pick a signup or sale from: the last 30 days of the `actions` report, from
 * the cache (docs/SPEC.md section 11.2). Null when the site can't reach Google or GA4
 * didn't answer; the picker then still takes a typed name.
 */
export async function loadPickerEvents(site: Site): Promise<PickerEvent[] | null> {
  if (site.status !== "ok") return null;
  const result = await loadReports(site, "30d", ["actions"]).catch(() => null);
  const data = result?.reports.actions.data;
  return data ? pickerEvents(data) : null;
}
