import { describe, expect, it } from "vitest";
import { plan } from "@/config/plans";
import {
  accessInWords,
  monthsFreeLabel,
  monthsFreeOnYearly,
  priceInWords,
  yearlyLabel,
  yearlySaving,
} from "./prices";

describe("prices", () => {
  it("works out the months free from the prices", () => {
    expect(monthsFreeOnYearly()).toBe(2);
    expect(monthsFreeOnYearly({ month: 10, year: 100 })).toBe(2);
    expect(monthsFreeOnYearly({ month: 9, year: 99 })).toBe(1);
    expect(yearlyLabel()).toBe("Yearly · 2 months free");
  });

  it("works out the yearly saving, in whole cents", () => {
    expect(yearlySaving()).toBe(9.8);
    expect(yearlySaving({ month: 9, year: 90 })).toBe(18);
    expect(monthsFreeLabel()).toBe("2 months free");
    expect(monthsFreeLabel({ month: 9, year: 99 })).toBe("1 month free");
  });

  it("states the prices in words from plans.ts", () => {
    expect(priceInWords("month")).toBe("$4.90 a month");
    expect(priceInWords("year")).toBe("$49 a year");
    expect(plan.prices).toEqual({ month: 4.9, year: 49 });
  });

  it("says the account in plain words", () => {
    const end = new Date("2027-10-11T12:00:00Z");
    expect(accessInWords({ kind: "trial", endsAt: end, daysLeft: 12 })).toBe(
      "Free trial · 12 days left · ends on 11 Oct 2027",
    );
    expect(accessInWords({ kind: "trial", endsAt: end, daysLeft: 1 })).toBe(
      "Free trial · last day · ends on 11 Oct 2027",
    );
    expect(accessInWords({ kind: "ended", endedAt: end })).toBe("Free trial ended on 11 Oct 2027");
    const paid = {
      kind: "paid",
      interval: "year",
      renewsAt: end,
      cancelAtPeriodEnd: false,
      pastDue: false,
    } as const;
    expect(accessInWords(paid)).toBe("$49 a year · renews on 11 Oct 2027");
    expect(accessInWords({ ...paid, cancelAtPeriodEnd: true })).toBe(
      "$49 a year · ends on 11 Oct 2027",
    );
    expect(accessInWords({ ...paid, interval: "month" })).toBe(
      "$4.90 a month · renews on 11 Oct 2027",
    );
    expect(accessInWords({ ...paid, interval: null, renewsAt: null })).toBe("Subscribed");
  });
});
