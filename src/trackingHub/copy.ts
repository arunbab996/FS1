import type { TrackingEvent } from "./types";

type Move = Extract<TrackingEvent, { type: "move" }>;

/** A move in a few plain words, for cards and the drawer. */
export function shortMove(e: Move): string {
  const { before, after } = e.detail;
  switch (e.subtype) {
    case "started_company":
      return `Just started a new company, ${after.company}.`;
    case "stealth_or_exploring":
      return after.headline.startsWith("Exploring") ? `Left ${before.company}. Now exploring what's next.` : `Left ${before.company}. Now building something new.`;
    case "left_job":
      return `Left ${before.company}. No new role yet.`;
    case "new_job":
      return `Just joined ${after.company} as ${after.title}.`;
    case "title_change":
      return `Now ${after.title} at ${after.company}.`;
    default:
      return "Updated their profile.";
  }
}

export const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
export const monthName = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long" });

