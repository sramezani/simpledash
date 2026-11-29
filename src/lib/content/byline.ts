import { brand } from "@/config/theme";
import { formatDay } from "@/lib/format";

/**
 * The date in a page's byline (docs/SPEC.md section 30): the day someone last did its steps
 * for real ("Checked on"), or, until then, the day it last changed ("Updated").
 */
export function bylineDate(page: { updated: string; checked?: string }): {
  label: "Checked on" | "Updated";
  date: string;
} {
  return page.checked
    ? { label: "Checked on", date: page.checked }
    : { label: "Updated", date: page.updated };
}

/** The byline as plain text, for the Markdown copies: "By Sia · Checked on 29 Nov 2026". */
export function bylineText(page: { updated: string; checked?: string }): string {
  const { label, date } = bylineDate(page);
  return `By ${brand.makerName} · ${label} ${formatDay(date, true)}`;
}
