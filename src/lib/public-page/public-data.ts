import type { Payloads } from "@/lib/ga4/reports";

/**
 * The `actions` report as a public page may hold it: the signup event's counts only, so a
 * site's other event names never reach a public page.
 */
export function publicActions(
  actions: Payloads["actions"] | null,
  signupEvent: string | null,
): Payloads["actions"] | null {
  if (!actions) return null;
  const only = (r: Record<string, number>) =>
    signupEvent && r[signupEvent] !== undefined ? { [signupEvent]: r[signupEvent] } : {};
  return {
    current: only(actions.current),
    previous: only(actions.previous),
    people: only(actions.people),
    keyEvents: [],
    complete: actions.complete,
  };
}
