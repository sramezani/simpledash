import "server-only";
import { render } from "@react-email/components";
import { and, eq, gt, inArray, isNull, lte, not, or, sql, type SQL } from "drizzle-orm";
import { TRIAL_DAYS } from "@/config/plans";
import { PAID_STATUSES } from "@/lib/billing/plan";
import { db } from "@/lib/db/client";
import { billing, user } from "@/lib/db/schema";
import { AccountEmail } from "@/lib/email/account-email";
import { sendBatch } from "@/lib/email/send";
import { trialEmail, trialEmailText, type TrialEmailKind } from "@/lib/email/trial";
import { env } from "@/lib/env";
import { reportError } from "@/lib/report-error";
import { settingsRoutes } from "@/lib/settings-routes";

const DAY = 24 * 60 * 60 * 1000;
/** "Your trial ends soon" goes out this long before the end. */
export const REMINDER_BEFORE = 3 * DAY;
/** "Your trial ended" isn't sent for trials that ended longer ago than this (a late first run). */
const ENDED_WITHIN = 7 * DAY;

/** The billing column that marks each email sent. */
const SENT = {
  ending: "trialReminderSentAt",
  ended: "trialEndedSentAt",
  plan_change: "planChangeSentAt",
} as const satisfies Record<TrialEmailKind, keyof typeof billing.$inferSelect>;

/** Who is due each email now. */
function dueWhere(kind: TrialEmailKind, now: Date): SQL | undefined {
  const unpaid = or(isNull(billing.status), not(inArray(billing.status, [...PAID_STATUSES])));
  // SimpleDash's own accounts never pause, so they get none of these.
  const notStaff =
    env.ADMIN_EMAILS.length > 0
      ? not(inArray(sql`lower(${user.email})`, env.ADMIN_EMAILS))
      : undefined;
  const when: Record<TrialEmailKind, SQL | undefined> = {
    ending: and(
      gt(billing.trialEndsAt, now),
      lte(billing.trialEndsAt, new Date(now.getTime() + REMINDER_BEFORE)),
    ),
    ended: and(
      lte(billing.trialEndsAt, now),
      gt(billing.trialEndsAt, new Date(now.getTime() - ENDED_WITHIN)),
    ),
    // Accounts made before their trial started: the ones that were on Free (migration 0009).
    plan_change: and(
      gt(billing.trialEndsAt, now),
      sql`${user.createdAt} < ${billing.trialEndsAt} - make_interval(days => ${TRIAL_DAYS + 1})`,
    ),
  };
  return and(unpaid, notStaff, isNull(billing[SENT[kind]]), when[kind]);
}

/**
 * Sends one kind of trial email to everyone due (docs/SPEC.md section 16). Each row is
 * claimed first (its sent column set), so an email goes out once; a failed batch is
 * released again for the next run.
 */
export async function sendTrialEmails(kind: TrialEmailKind, now: Date = new Date()) {
  const sent = billing[SENT[kind]];
  const due = await db
    .select({ userId: billing.userId, email: user.email, trialEndsAt: billing.trialEndsAt })
    .from(billing)
    .innerJoin(user, eq(user.id, billing.userId))
    .where(dueWhere(kind, now))
    .limit(100);
  if (due.length === 0) return 0;

  const claimed = await db
    .update(billing)
    .set({ [SENT[kind]]: now })
    .where(
      and(
        inArray(
          billing.userId,
          due.map((d) => d.userId),
        ),
        isNull(sent),
      ),
    )
    .returning({ userId: billing.userId });
  const ids = new Set(claimed.map((c) => c.userId));
  const people = due.filter((d) => ids.has(d.userId));
  if (people.length === 0) return 0;

  const emails = await Promise.all(
    people.map(async (p) => {
      const content = trialEmail(kind, {
        trialEndsAt: p.trialEndsAt,
        billingUrl: `${env.APP_URL}${settingsRoutes.billing}`,
        dashboardUrl: `${env.APP_URL}/dashboard`,
      });
      return {
        to: p.email,
        subject: content.subject,
        html: await render(<AccountEmail email={content} />),
        text: trialEmailText(content),
      };
    }),
  );
  try {
    await sendBatch(emails);
  } catch (error) {
    await db
      .update(billing)
      .set({ [SENT[kind]]: null })
      .where(inArray(billing.userId, [...ids]));
    reportError("Trial emails failed", error, { kind });
    throw error;
  }
  return people.length;
}

/** Hourly at :10: the "3 days left" and "trial ended" emails. */
export async function trialEmailsJob(now: Date = new Date()) {
  const ending = await sendTrialEmails("ending", now);
  const ended = await sendTrialEmails("ended", now);
  return { ending, ended };
}

/** Once, by hand after the deploy that ends Free: tells accounts from before the trial. */
export async function planChangeEmailJob(now: Date = new Date()) {
  let sentCount = 0;
  // In batches of 100 until nobody is left.
  for (let i = 0; i < 50; i++) {
    const n = await sendTrialEmails("plan_change", now);
    sentCount += n;
    if (n === 0) break;
  }
  return { sent: sentCount };
}
