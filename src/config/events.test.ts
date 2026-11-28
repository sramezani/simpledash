import { describe, expect, it } from "vitest";
import {
  EVENT_NAME,
  eventInfo,
  eventNameInWords,
  knownEvents,
  pickedEvent,
  suggestedFor,
} from "./events";

describe("events in plain words", () => {
  it("names Google's events by what they mean", () => {
    expect(eventInfo("click")).toMatchObject({
      label: "Clicks to other sites",
      group: "interaction",
      detail: { dimension: "linkDomain", title: "Sites they went to" },
    });
    expect(eventInfo("page_view").group).toBe("automatic");
    expect(eventInfo("form_start").next).toBe("form_submit");
    expect(eventInfo("sign_up").group).toBe("recommended");
  });

  it("shows the site's own events by their name, without guessing what they mean", () => {
    expect(eventInfo("trial_started")).toMatchObject({
      label: "Trial started",
      group: "custom",
      about: null,
      detail: null,
    });
    expect(eventNameInWords("signUpComplete")).toBe("Sign up complete");
    expect(eventNameInWords("cta-click")).toBe("Cta click");
    // Object keys are never mistaken for events.
    expect(eventInfo("constructor").group).toBe("custom");
  });

  it("only points pairs at events in the list", () => {
    for (const [name, e] of Object.entries(knownEvents)) {
      if (e.next) expect(knownEvents[e.next], `${name} → ${e.next}`).toBeDefined();
      expect(EVENT_NAME.test(name), name).toBe(true);
    }
  });

  it("checks GA4's event name rules", () => {
    expect(EVENT_NAME.test("sign_up")).toBe(true);
    expect(EVENT_NAME.test("1st_visit")).toBe(false);
    expect(EVENT_NAME.test("has space")).toBe(false);
    expect(EVENT_NAME.test("a".repeat(41))).toBe(false);
  });

  it("suggests signup and sale events from their names only", () => {
    expect(suggestedFor("signup", "sign_up")).toBe(true);
    expect(suggestedFor("signup", "trial_started")).toBe(true);
    expect(suggestedFor("signup", "page_view")).toBe(false);
    expect(suggestedFor("sale", "purchase")).toBe(true);
    expect(suggestedFor("sale", "close_convert_lead")).toBe(true);
    expect(suggestedFor("sale", "scroll")).toBe(false);
  });
});

describe("pickedEvent", () => {
  const form = (entries: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(entries)) data.set(k, v);
    return data;
  };
  it("takes the typed name over the list, and only valid names", () => {
    expect(pickedEvent(form({ event: "sign_up" }))).toBe("sign_up");
    expect(pickedEvent(form({ event: "sign_up", customEvent: " trial_started " }))).toBe(
      "trial_started",
    );
    expect(pickedEvent(form({ customEvent: "has space" }))).toBeNull();
    expect(pickedEvent(form({}))).toBeNull();
  });
});
