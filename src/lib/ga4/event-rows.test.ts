import { describe, expect, it } from "vitest";
import { eventSections, pairFact, pickerEvents } from "./event-rows";
import type { Payloads } from "./reports";

const actions: Payloads["actions"] = {
  current: {
    page_view: 900,
    click: 40,
    sign_up: 12,
    form_start: 30,
    form_submit: 9,
    trial_started: 4,
  },
  previous: { page_view: 800, click: 50, sign_up: 8, form_submit: 0, scroll: 20, purchase: 3 },
  people: {
    page_view: 300,
    click: 30,
    sign_up: 12,
    form_start: 25,
    form_submit: 9,
    trial_started: 4,
  },
  keyEvents: ["purchase", "sign_up"],
  complete: true,
};
const options = { signupEvent: "sign_up", saleEvent: null, visitors: 300, comparable: true };

describe("eventSections", () => {
  it("groups events: the chosen signup, key events, what people did, the site's own, automatic", () => {
    const sections = eventSections(actions, options);
    expect(sections.map((s) => [s.id, s.rows.map((r) => r.name)])).toEqual([
      ["goals", ["sign_up"]],
      ["key", ["purchase"]],
      ["interaction", ["click", "form_start", "form_submit", "scroll"]],
      ["custom", ["trial_started"]],
      ["automatic", ["page_view"]],
    ]);
  });

  it("gives each row its count, people, share of visitors and change", () => {
    const click = eventSections(actions, options)
      .flatMap((s) => s.rows)
      .find((r) => r.name === "click")!;
    expect(click).toMatchObject({
      label: "Clicks to other sites",
      count: 40,
      previous: 50,
      people: 30,
      share: 10,
      change: -20,
      trend: null,
    });
  });

  it("says when an event is new, or stopped, as a fact", () => {
    const rows = eventSections(actions, options).flatMap((s) => s.rows);
    expect(rows.find((r) => r.name === "scroll")).toMatchObject({ count: 0, trend: "stopped" });
    expect(rows.find((r) => r.name === "trial_started")).toMatchObject({
      trend: "new",
      change: null,
    });
    // Not comparable: no change and no trend at all.
    const today = eventSections(actions, { ...options, comparable: false }).flatMap((s) => s.rows);
    expect(today.every((r) => r.change === null && r.trend === null)).toBe(true);
  });

  it("always shows the chosen sale, also with no row from GA4 (a real zero)", () => {
    const sections = eventSections(actions, { ...options, saleEvent: "refund" });
    expect(sections[0]!.rows.map((r) => [r.name, r.role, r.count])).toEqual([
      ["sign_up", "signup", 12],
      ["refund", "sale", 0],
    ]);
  });
});

describe("pairFact", () => {
  it("counts the people behind an event and the one it leads to", () => {
    expect(pairFact(actions, "form_start")).toEqual({
      from: "form_start",
      to: "form_submit",
      fromPeople: 25,
      toPeople: 9,
    });
    expect(pairFact(actions, "click")).toBeNull();
  });
});

describe("pickerEvents", () => {
  it("lists every event but the automatic ones, busiest first, with key events", () => {
    expect(pickerEvents(actions).map((e) => [e.name, e.count, e.key])).toEqual([
      ["click", 40, false],
      ["form_start", 30, false],
      ["sign_up", 12, true],
      ["form_submit", 9, false],
      ["trial_started", 4, false],
      ["purchase", 0, true],
    ]);
  });
});
