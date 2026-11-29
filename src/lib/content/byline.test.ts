import { describe, expect, it } from "vitest";
import { bylineDate, bylineText } from "./byline";

describe("bylineDate", () => {
  it("shows the checked date once someone has redone the page's steps", () => {
    expect(bylineDate({ updated: "2026-11-08", checked: "2026-11-29" })).toEqual({
      label: "Checked on",
      date: "2026-11-29",
    });
  });

  it("falls back to the updated date, and never calls it checked", () => {
    expect(bylineDate({ updated: "2026-11-08" })).toEqual({ label: "Updated", date: "2026-11-08" });
  });
});

describe("bylineText", () => {
  it("names Sia and the date in words", () => {
    expect(bylineText({ updated: "2026-11-08", checked: "2026-11-29" })).toBe(
      "By Sia · Checked on 29 Nov 2026",
    );
    expect(bylineText({ updated: "2026-10-16" })).toBe("By Sia · Updated 16 Oct 2026");
  });
});
