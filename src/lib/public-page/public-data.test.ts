import { describe, expect, it } from "vitest";
import { publicActions } from "./public-data";

describe("publicActions", () => {
  const actions = {
    current: { sign_up: 12, admin_export: 3 },
    previous: { sign_up: 8 },
    people: { sign_up: 11, admin_export: 1 },
    keyEvents: ["sign_up"],
    complete: true,
  };

  it("keeps only the signup event's counts", () => {
    expect(publicActions(actions, "sign_up")).toEqual({
      current: { sign_up: 12 },
      previous: { sign_up: 8 },
      people: { sign_up: 11 },
      keyEvents: [],
      complete: true,
    });
  });

  it("keeps no event names when the page doesn't show Signups", () => {
    expect(publicActions(actions, null)).toMatchObject({ current: {}, previous: {}, people: {} });
    expect(publicActions(null, "sign_up")).toBeNull();
  });
});
