/**
 * How much an assistant can ask (docs/SPEC.md section 32). An assistant can ask far more
 * than a person clicks, and every new period costs Google quota, so each user gets a budget (docs/SPEC.md section 32.1).
 * In memory: SimpleDash runs as one server. Pure apart from the clock, so it is tested.
 */
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const MCP_LIMITS = {
  /** Tool calls per user per hour. */
  callsPerHour: 300,
  /**
   * Fresh Google questions per user per hour: a custom date range, or an explore or SEO
   * answer that isn't cached. Each site has its own GA4 quota (SimpleDash gets 14,000 tokens
   * an hour per property), so this only stops a runaway chat.
   */
  freshPerHour: 120,
  /** "Is this page in Google?" per user per day (Google allows 2,000 per site per day). */
  inspectionsPerDay: 50,
} as const;

const windows = new Map<string, number[]>();

function take(key: string, limit: number, span: number, now: number) {
  const recent = (windows.get(key) ?? []).filter((t) => now - t < span);
  if (recent.length >= limit) {
    windows.set(key, recent);
    const retryMinutes = Math.max(1, Math.ceil((recent[0]! + span - now) / 60_000));
    return { ok: false as const, retryMinutes };
  }
  recent.push(now);
  windows.set(key, recent);
  if (windows.size > 10_000) windows.clear();
  return { ok: true as const };
}

export const takeCall = (userId: string, now = Date.now()) =>
  take(`call:${userId}`, MCP_LIMITS.callsPerHour, HOUR, now);
export const takeFresh = (userId: string, now = Date.now()) =>
  take(`fresh:${userId}`, MCP_LIMITS.freshPerHour, HOUR, now);
export const takeInspection = (userId: string, now = Date.now()) =>
  take(`inspect:${userId}`, MCP_LIMITS.inspectionsPerDay, DAY, now);

/** Tests only. */
export function resetMcpLimits() {
  windows.clear();
}
