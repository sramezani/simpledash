"use server";

import type { Route } from "next";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import type { PickState } from "@/components/shared/event-choices";
import { pickedEvent } from "@/config/events";
import { requireSite } from "@/lib/auth/session";
import { hasAccess } from "@/lib/billing/plan";
import { db } from "@/lib/db/client";
import { site as siteTable } from "@/lib/db/schema";
import { settingsRoutes } from "@/lib/settings-routes";
import { getSiteContext } from "@/lib/sites/sites";

/**
 * "What counts as a sale?" for one site (docs/SPEC.md section 28.3). Bound to a site ID
 * on the page; `requireSite` checks it's the user's own.
 */

const PAGE = /^\/[^\s?#]{0,200}$/;

/**
 * Saves what counts as a sale: `kind` "event" (any GA4 event name, from the list or typed),
 * "page" (views of a thank-you page) or "none". From the dashboard's Sales panel, the
 * site's settings and an event's "Use as sale".
 */
export async function chooseSaleAction(
  siteId: string,
  _state: PickState,
  formData: FormData,
): Promise<PickState> {
  const found = await requireSite(siteId);
  const { access } = await getSiteContext(found.user.id);
  if (!hasAccess(access)) redirect(settingsRoutes.billing as Route);
  const kind = formData.get("kind") ?? "event";
  let saleEvent: string | null = null;
  let salePage: string | null = null;
  if (kind === "event") {
    saleEvent = pickedEvent(formData);
    if (!saleEvent) {
      return {
        error: "Pick an event, or type its exact name: a letter, then letters, numbers or _.",
      };
    }
  } else if (kind === "page") {
    const page = formData.get("page");
    const path = typeof page === "string" ? page.trim() : "";
    if (!PAGE.test(path))
      return { error: "A page starts with / and has no spaces, like /thank-you." };
    salePage = path.length > 1 ? path.replace(/\/+$/, "") : path;
  }
  await db.update(siteTable).set({ saleEvent, salePage }).where(eq(siteTable.id, found.site.id));
  refresh();
  return { saved: true };
}
