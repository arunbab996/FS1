/** Date filter shared by Scout and Watcher: last 7 days, last 30 days or a custom range. */
export type DatePreset = "7d" | "30d" | "custom";
export interface DateRange {
  preset: DatePreset;
  /** Custom range, as yyyy-mm-dd (inclusive). */
  from: string;
  to: string;
}

const DAY = 86_400_000;

export function isoDay(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const DEFAULT_RANGE: DateRange = {
  preset: "30d",
  from: isoDay(Date.now() - 13 * DAY),
  to: isoDay(Date.now()),
};

function localStart(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

export function inRange(iso: string, r: DateRange, now = Date.now()): boolean {
  const t = new Date(iso).getTime();
  if (r.preset === "7d") return now - t < 7 * DAY;
  if (r.preset === "30d") return now - t < 30 * DAY;
  return t >= localStart(r.from) && t < localStart(r.to) + DAY;
}

export function shortDate(day: string): string {
  return new Date(localStart(day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

/** For summaries: "in the last 7 days", "from 3 Nov to 20 Nov", "on 3 Nov". */
export function rangePhrase(r: DateRange): string {
  if (r.preset === "7d") return "in the last 7 days";
  if (r.preset === "30d") return "in the last 30 days";
  return r.from === r.to
    ? `on ${shortDate(r.from)}`
    : `from ${shortDate(r.from)} to ${shortDate(r.to)}`;
}
