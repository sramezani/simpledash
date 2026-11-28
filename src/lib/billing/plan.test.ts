import { describe, expect, it } from "vitest";
import { TRIAL_DAYS } from "@/config/plans";
import {
  access,
  daysLeft,
  hasAccess,
  isPaidStatus,
  keepTrialUntil,
  showsPoweredBy,
  trialEnd,
} from "./plan";

const now = new Date("2026-11-28T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
const base = {
  status: null,
  planInterval: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  trialEndsAt: new Date(now.getTime() + 12 * day),
};

describe("access", () => {
  it("is a trial with the days left until it ends", () => {
    expect(access(base, now)).toEqual({ kind: "trial", endsAt: base.trialEndsAt, daysLeft: 12 });
    expect(access({ ...base, trialEndsAt: new Date(now.getTime() + 60_000) }, now)).toMatchObject({
      kind: "trial",
      daysLeft: 1,
    });
  });

  it("ends when the trial is over and nothing is paid, also after a subscription stopped", () => {
    const over = { ...base, trialEndsAt: new Date(now.getTime() - day) };
    expect(access(over, now)).toEqual({ kind: "ended", endedAt: over.trialEndsAt });
    for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]) {
      expect(access({ ...over, status, plan: "pro" }, now).kind).toBe("ended");
    }
    // A stopped subscription during the trial still has the rest of the trial.
    expect(access({ ...base, status: "canceled" }, now).kind).toBe("trial");
  });

  it("is paid for active, trialing (subscribed early) and past due", () => {
    const renews = new Date("2027-11-28T00:00:00Z");
    for (const status of ["active", "trialing", "past_due"]) {
      expect(
        access({ ...base, status, planInterval: "year", currentPeriodEnd: renews }, now),
      ).toEqual({
        kind: "paid",
        interval: "year",
        renewsAt: renews,
        cancelAtPeriodEnd: false,
        pastDue: status === "past_due",
      });
    }
  });

  it("never pauses staff accounts (ADMIN_EMAILS)", () => {
    const over = { ...base, trialEndsAt: new Date(now.getTime() - day) };
    expect(access(over, now, true)).toMatchObject({ kind: "paid", interval: null });
  });

  it("keeps cancel at period end on a paid plan", () => {
    expect(access({ ...base, status: "active", cancelAtPeriodEnd: true }, now)).toMatchObject({
      kind: "paid",
      cancelAtPeriodEnd: true,
    });
  });
});

describe("what access allows", () => {
  it("works during the trial and when paid, and pauses when it ended", () => {
    expect(hasAccess({ kind: "trial", endsAt: now, daysLeft: 3 })).toBe(true);
    expect(hasAccess({ kind: "ended", endedAt: now })).toBe(false);
    expect(
      hasAccess({
        kind: "paid",
        interval: "month",
        renewsAt: null,
        cancelAtPeriodEnd: false,
        pastDue: false,
      }),
    ).toBe(true);
  });

  it("shows Powered by SimpleDash until the account pays", () => {
    expect(showsPoweredBy({ kind: "trial", endsAt: now, daysLeft: 3 })).toBe(true);
    expect(
      showsPoweredBy({
        kind: "paid",
        interval: "year",
        renewsAt: null,
        cancelAtPeriodEnd: false,
        pastDue: false,
      }),
    ).toBe(false);
  });
});

describe("trial dates", () => {
  it("ends TRIAL_DAYS after it starts, and counts today as a day left", () => {
    expect(trialEnd(now).getTime() - now.getTime()).toBe(TRIAL_DAYS * day);
    expect(daysLeft(trialEnd(now), now)).toBe(TRIAL_DAYS);
    expect(daysLeft(new Date(now.getTime() + 1), now)).toBe(1);
    expect(daysLeft(new Date(now.getTime() - day), now)).toBe(1);
  });

  it("keeps the free days when someone subscribes early, if Stripe allows it", () => {
    const end = new Date(now.getTime() + 10 * day);
    expect(keepTrialUntil(end, now)).toBe(Math.floor(end.getTime() / 1000));
    // Stripe wants a trial end at least 48 hours away: closer, the first payment is now.
    expect(keepTrialUntil(new Date(now.getTime() + 47 * 3600_000), now)).toBeNull();
    expect(keepTrialUntil(new Date(now.getTime() - day), now)).toBeNull();
  });

  it("knows Stripe's paying states", () => {
    expect(isPaidStatus("active")).toBe(true);
    expect(isPaidStatus("past_due")).toBe(true);
    expect(isPaidStatus("canceled")).toBe(false);
    expect(isPaidStatus(null)).toBe(false);
  });
});
