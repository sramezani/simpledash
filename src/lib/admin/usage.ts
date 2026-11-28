import "server-only";
import {
  and,
  count,
  countDistinct,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { PAID_STATUSES } from "@/lib/billing/plan";
import { db } from "@/lib/db/client";
import {
  billing,
  mcpDay,
  oauthConsent,
  publicPage,
  site,
  user,
  userSettings,
} from "@/lib/db/schema";

const DAY = 24 * 60 * 60 * 1000;

export type Usage = {
  signups: { total: number; last7: number; last30: number };
  sites: { connected: number; needsReconnect: number };
  /** Accounts by state. `otherPaid`: paying without a known interval. */
  plans: { trial: number; ended: number; monthly: number; yearly: number; otherPaid: number };
  /** Paying ÷ all accounts. Null with no accounts. */
  paidShare: number | null;
  publicPages: number;
  /** Accounts with the Monday email on that still get it (on the trial or paying). */
  weeklyEmail: number;
  /** AI assistants (MCP): accounts with one connected, and who asked in the last 7 days. */
  assistants: { connectedAccounts: number; activeAccounts7: number; calls7: number };
};

/**
 * `count(*) filter (where …)`, as a number. Conditions use Drizzle's operators: a Date
 * inside a raw sql`` template isn't converted by the driver.
 */
const countWhere = (condition: SQL | undefined) =>
  sql<number>`count(*) filter (where ${condition})`.mapWith(Number);

/** Usage counts for /admin (docs/SPEC.md section 20). Counts only, nothing per person. */
export async function getUsage(now: Date = new Date()): Promise<Usage> {
  const paid = inArray(billing.status, [...PAID_STATUSES]);
  const unpaid = or(isNull(billing.status), not(paid));
  const inTrial = gt(billing.trialEndsAt, now);
  const weekAgo = new Date(now.getTime() - 7 * DAY).toISOString().slice(0, 10);
  const [[users], [sites], [plans], [pages], [emails], [connected], [asked]] = await Promise.all([
    db
      .select({
        total: count(),
        last7: countWhere(gte(user.createdAt, new Date(now.getTime() - 7 * DAY))),
        last30: countWhere(gte(user.createdAt, new Date(now.getTime() - 30 * DAY))),
      })
      .from(user),
    db
      .select({
        connected: countWhere(eq(site.status, "ok")),
        needsReconnect: countWhere(eq(site.status, "needs_reconnect")),
      })
      .from(site)
      .where(eq(site.isActive, true)),
    db
      .select({
        trial: countWhere(and(unpaid, inTrial)),
        ended: countWhere(and(unpaid, not(inTrial))),
        monthly: countWhere(and(paid, eq(billing.planInterval, "month"))),
        yearly: countWhere(and(paid, eq(billing.planInterval, "year"))),
        otherPaid: countWhere(and(paid, isNull(billing.planInterval))),
      })
      .from(billing),
    db.select({ value: count() }).from(publicPage).where(eq(publicPage.enabled, true)),
    db
      .select({ value: count() })
      .from(userSettings)
      .innerJoin(billing, eq(billing.userId, userSettings.userId))
      .where(and(eq(userSettings.weeklyEmail, true), or(paid, inTrial))),
    db.select({ value: countDistinct(oauthConsent.userId) }).from(oauthConsent),
    db
      .select({
        accounts: countDistinct(mcpDay.userId),
        calls: sql<number>`coalesce(sum(${mcpDay.calls}), 0)`.mapWith(Number),
      })
      .from(mcpDay)
      .where(gte(mcpDay.day, weekAgo)),
  ]);
  const p = plans ?? { trial: 0, ended: 0, monthly: 0, yearly: 0, otherPaid: 0 };
  const paying = p.monthly + p.yearly + p.otherPaid;
  const all = paying + p.trial + p.ended;
  return {
    signups: users ?? { total: 0, last7: 0, last30: 0 },
    sites: sites ?? { connected: 0, needsReconnect: 0 },
    plans: p,
    paidShare: all > 0 ? paying / all : null,
    publicPages: pages?.value ?? 0,
    weeklyEmail: emails?.value ?? 0,
    assistants: {
      connectedAccounts: connected?.value ?? 0,
      activeAccounts7: asked?.accounts ?? 0,
      calls7: asked?.calls ?? 0,
    },
  };
}
