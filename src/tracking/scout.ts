import { BASE_EVENTS, BASE_PEOPLE } from "../trackingHub/data";
import { SNAPSHOT_FIELDS, type ProfileSnapshot, type TrackedPerson, type TrackingEvent } from "../trackingHub/types";
import type { Watchlist } from "./watchStore";

/**
 * Scout and Watcher for Investor Tracking, built on the same demo people and events as Tracking.
 * Scout: profile changes on LinkedIn and X. Watcher: who monitored people interact with on LinkedIn.
 */

export type ScoutCategory = "job" | "headline" | "bio" | "website";

export const CATEGORY_LABEL: Record<ScoutCategory, string> = {
  job: "Job change",
  headline: "Headline",
  bio: "Bio",
  website: "Website",
};

type Move = Extract<TrackingEvent, { type: "move" }>;
export type Engagement = Extract<TrackingEvent, { type: "engagement" }>;

export interface ScoutChange {
  event: Move;
  person: TrackedPerson;
  changed: (keyof ProfileSnapshot)[];
  category: ScoutCategory;
  platform: "LinkedIn" | "X";
  /** The summary, reworded for an X bio change. */
  summary: string;
}

const peopleById = new Map(BASE_PEOPLE.map((p) => [p.id, p]));

export function scoutChanges(): ScoutChange[] {
  return BASE_EVENTS.filter((e): e is Move => e.type === "move").flatMap((event) => {
    const person = peopleById.get(event.personId);
    if (!person) return [];
    const changed = SNAPSHOT_FIELDS.map((f) => f.key).filter((k) => event.detail.before[k] !== event.detail.after[k]);
    const category: ScoutCategory = changed.includes("company") || changed.includes("title") ? "job" : changed.includes("headline") ? "headline" : changed.includes("website") ? "website" : "bio";
    // Bio edits by people with an X account alternate between LinkedIn and X, so both platforms show.
    const onX = category === "bio" && Boolean(person.xHandle) && Number(event.id.slice(1)) % 2 === 0;
    return [
      {
        event,
        person,
        changed,
        category,
        platform: onX ? "X" : "LinkedIn",
        summary: onX ? `**${person.name}** updated their bio on X.` : event.summary,
      },
    ];
  });
}

export function watcherEvents(): { event: Engagement; actor: TrackedPerson }[] {
  return BASE_EVENTS.filter((e): e is Engagement => e.type === "engagement").flatMap((event) => {
    const actor = peopleById.get(event.personId);
    return actor ? [{ event, actor }] : [];
  });
}

/** Field names as Scout shows them: the About section is the bio. */
export const FIELD_LABEL = Object.fromEntries(SNAPSHOT_FIELDS.map((f) => [f.key, f.key === "about" ? "Bio" : f.label])) as Record<keyof ProfileSnapshot, string>;

/** The demo people each tab already watches. */
export const SCOUT_PEOPLE: TrackedPerson[] = [...new Map(scoutChanges().map((c) => [c.person.id, c.person])).values()];
export const WATCHER_PEOPLE: TrackedPerson[] = [...new Map(watcherEvents().map((e) => [e.actor.id, e.actor])).values()].sort((a, b) => a.name.localeCompare(b.name));

export function listOf(p: TrackedPerson): string {
  return p.source.type === "passed" ? "Passed signals" : p.source.label;
}

/** Ids and lower-case names of everyone watched on each tab, to spot duplicates when adding. */
export function watchedSets(w: Watchlist): { scout: Set<string>; watcher: Set<string> } {
  const scout = new Set<string>();
  const watcher = new Set<string>();
  for (const p of SCOUT_PEOPLE) if (!w.removed.scout.includes(p.id)) [p.id, p.name.toLowerCase()].forEach((k) => scout.add(k));
  for (const p of WATCHER_PEOPLE) if (!w.removed.watcher.includes(p.id)) [p.id, p.name.toLowerCase()].forEach((k) => watcher.add(k));
  for (const p of w.added) {
    if (p.scout) [p.id, p.name.toLowerCase()].forEach((k) => scout.add(k));
    if (p.watcher) [p.id, p.name.toLowerCase()].forEach((k) => watcher.add(k));
  }
  return { scout, watcher };
}
