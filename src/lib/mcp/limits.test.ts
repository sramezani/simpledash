import { afterEach, describe, expect, it } from "vitest";
import { MCP_LIMITS, resetMcpLimits, takeCall, takeFresh, takeInspection } from "./limits";

afterEach(() => resetMcpLimits());

describe("MCP limits", () => {
  it("allows the hourly calls, then says when to try again", () => {
    const now = 1_000_000;
    for (let i = 0; i < MCP_LIMITS.callsPerHour; i++) expect(takeCall("u", now + i).ok).toBe(true);
    const refused = takeCall("u", now + 1000);
    expect(refused).toEqual({ ok: false, retryMinutes: 60 });
    // Another user has their own budget, and the window slides.
    expect(takeCall("v", now).ok).toBe(true);
    expect(takeCall("u", now + 60 * 60 * 1000 + 1).ok).toBe(true);
  });

  it("keeps fresh Google questions to their own hourly budget", () => {
    for (let i = 0; i < MCP_LIMITS.freshPerHour; i++) expect(takeFresh("u", i).ok).toBe(true);
    expect(takeFresh("u", 200).ok).toBe(false);
    // Calls are counted apart: a cached answer still goes through.
    expect(takeCall("u", 200).ok).toBe(true);
  });

  it("counts page checks per day", () => {
    for (let i = 0; i < MCP_LIMITS.inspectionsPerDay; i++)
      expect(takeInspection("u", i).ok).toBe(true);
    expect(takeInspection("u", 100).ok).toBe(false);
  });
});
