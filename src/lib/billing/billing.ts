import "server-only";
import { eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { env } from "@/lib/env";
import { billing, user, userSettings, type Billing } from "@/lib/db/schema";
import { access, PAID_STATUSES, trialEnd, type Access } from "./plan";
import type { SubscriptionFacts } from "./webhook";

/**
 * Creates the billing and settings rows for a new user (a Better Auth hook): the free
 * trial starts now, with no card.
 */
export async function createUserRows(userId: string, now: Date = new Date()) {
  await db
    .insert(billing)
    .values({ userId, trialEndsAt: trialEnd(now) })
    .onConflictDoNothing();
  await db.insert(userSettings).values({ userId }).onConflictDoNothing();
}

/** The user's billing row; created (a trial from now) if it's missing. */
export async function getBilling(userId: string): Promise<Billing> {
  const row = await db.query.billing.findFirst({ where: eq(billing.userId, userId) });
  if (row) return row;
  await createUserRows(userId);
  return (await db.query.billing.findFirst({ where: eq(billing.userId, userId) }))!;
}

/** True for an address in ADMIN_EMAILS: SimpleDash's own accounts never pause. */
export async function isStaff(userId: string): Promise<boolean> {
  if (env.ADMIN_EMAILS.length === 0) return false;
  const row = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { email: true },
  });
  return !!row && env.ADMIN_EMAILS.includes(row.email.toLowerCase());
}

export async function getAccess(userId: string, now: Date = new Date()): Promise<Access> {
  const [row, staff] = await Promise.all([getBilling(userId), isStaff(userId)]);
  return access(row, now, staff);
}

/** Saves a subscription state unless a newer one is already stored (the webhook). */
export async function applySubscription(userId: string, facts: SubscriptionFacts, stateAt: Date) {
  const values = {
    status: facts.status,
    plan: facts.plan,
    stripeCustomerId: facts.customerId,
    stripeSubscriptionId: facts.subscriptionId,
    planInterval: facts.interval,
    currentPeriodEnd: facts.currentPeriodEnd,
    cancelAtPeriodEnd: facts.cancelAtPeriodEnd,
    stateAt,
  };
  const rows = await db
    .insert(billing)
    .values({ userId, ...values })
    .onConflictDoUpdate({
      target: billing.userId,
      set: values,
      // Typed operators, not a raw sql`` template: the driver only converts a Date
      // bound to a column.
      setWhere: or(isNull(billing.stateAt), lte(billing.stateAt, stateAt)),
    })
    .returning({ userId: billing.userId });
  return rows.length > 0;
}

/** False once the account was deleted. */
export async function userExists(userId: string): Promise<boolean> {
  const row = await db.query.user.findFirst({ where: eq(user.id, userId), columns: { id: true } });
  return !!row;
}

export async function findUserByCustomer(customerId: string): Promise<string | null> {
  const row = await db.query.billing.findFirst({ where: eq(billing.stripeCustomerId, customerId) });
  return row?.userId ?? null;
}

/**
 * A subquery of the users with access (a trial that runs, or a subscription), for jobs:
 * accounts whose trial ended get no email and no Google calls.
 */
export function userIdsWithAccess(now: Date = new Date()) {
  const staff =
    env.ADMIN_EMAILS.length > 0 ? inArray(sql`lower(${user.email})`, env.ADMIN_EMAILS) : undefined;
  return db
    .select({ userId: billing.userId })
    .from(billing)
    .innerJoin(user, eq(user.id, billing.userId))
    .where(or(inArray(billing.status, [...PAID_STATUSES]), gt(billing.trialEndsAt, now), staff));
}
