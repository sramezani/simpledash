import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/lib/db/client";
import { publicPage, type Site } from "@/lib/db/schema";
import { publicLiveEvents } from "@/lib/ga4/live";
import { getLive, getLiveCount, LIVE_TTL } from "@/lib/ga4/realtime";
import { publicSiteOf } from "@/lib/public-page/view";

// Which site a slug's live count shows, kept 60 seconds, so a busy public page doesn't send
// every visitor's poll to the database.
type Found = { site: Site; signupEvent: string | null } | null;
const lookups = new Map<string, { found: Found; until: number }>();
const LOOKUP_MS = 60_000;

async function liveSiteFor(slug: string): Promise<Found> {
  const hit = lookups.get(slug);
  if (hit && hit.until > Date.now()) return hit.found;
  let found: Found = null;
  const page = await db.query.publicPage.findFirst({ where: eq(publicPage.slug, slug) });
  if (page?.enabled && page.cards.includes("live")) {
    const resolved = await publicSiteOf(page);
    if (resolved && !resolved.paused) {
      // The signup event is public only when the page shows Signups.
      const signupEvent = page.cards.includes("signups") ? resolved.site.signupEvent : null;
      found = { site: resolved.site, signupEvent };
    }
  }
  if (lookups.size > 1000) lookups.clear();
  lookups.set(slug, { found, until: Date.now() + LOOKUP_MS });
  return found;
}

/**
 * Live data for a public page with "Right now" turned on: the count, or with ?view=full
 * everything the live view shows. Shares the dashboard's 20-second cache.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/p/[slug]/live">) {
  await connection();
  const { slug } = await ctx.params;
  if (slug.length > 40) return new Response("Not found", { status: 404 });
  const found = await liveSiteFor(slug);
  if (!found) return new Response("Not found", { status: 404 });
  try {
    const full = new URL(request.url).searchParams.get("view") === "full";
    const live = full
      ? await getLive(found.site).then((l) => ({
          ...l,
          events: publicLiveEvents(l.events, found.signupEvent),
        }))
      : await getLiveCount(found.site);
    const seconds = LIVE_TTL / 1000;
    return Response.json(live, {
      headers: { "Cache-Control": `public, max-age=${seconds}, s-maxage=${seconds}` },
    });
  } catch {
    return Response.json({ error: "Live numbers aren't available right now." }, { status: 503 });
  }
}
