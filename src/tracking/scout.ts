import { BASE_EVENTS, BASE_PEOPLE } from "../trackingHub/data";
import { SNAPSHOT_FIELDS, type ProfileSnapshot, type TrackedPerson, type TrackingEvent } from "../trackingHub/types";
import type { Watchlist } from "./watchStore";
import { PASSED_SIGNALS, TRACKED_PEOPLE, type TractionPerson } from "./traction";

/**
 * Scout and Watcher for Investor Tracking, built on the same demo people and events as Tracking.
 * Scout: profile changes on LinkedIn and X. Watcher: who monitored people interact with on LinkedIn.
 */

export type ScoutCategory = "job" | "headline" | "bio" | "website" | "profile";

export const CATEGORY_LABEL: Record<ScoutCategory, string> = {
  job: "Job change",
  headline: "Headline",
  bio: "Bio",
  website: "Website",
  profile: "Profile update",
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
  /** Where the change came from: Scout's own monitoring, or Traction's people lists. */
  origin: "scout" | "traction";
  /** Traction's one-line note on what changed (Traction records no before/after). */
  note?: string;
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
        origin: "scout" as const,
      },
    ];
  });
}

const EMPTY: ProfileSnapshot = { headline: "", company: "", title: "", location: "", about: "", website: "" };

/** Traction's People lists (passed signals and tracked people) as Scout changes, tagged "traction". */
function fromTraction(t: TractionPerson, passed: boolean): ScoutChange {
  const note = t.highlights[0] ?? "Updated profile";
  const joined = note.match(/^Started working at (.+)$/i)?.[1];
  const started = /started a new company/i.test(note);
  const left = /left/i.test(note);
  const subtype: Move["subtype"] = started ? "started_company" : joined ? "new_job" : left ? "left_job" : "profile_edit";
  const summary = started ? `**${t.name}** started a new company.` : joined ? `**${t.name}** started working at **${joined}**.` : left ? `**${t.name}** left their previous job.` : `**${t.name}** updated their LinkedIn profile.`;
  const after: ProfileSnapshot = { ...EMPTY, headline: t.headline, location: t.location, company: joined ?? "" };
  const iso = new Date(`${t.changeOn} 09:00`).toISOString();
  const owner = t.addedBy ?? "Unassigned";
  const person: TrackedPerson = {
    id: t.id,
    name: t.name,
    headline: t.headline,
    location: t.location,
    country: "",
    roles: ["talent"],
    watch: { moves: true, engagement: false, follows: false },
    source: passed ? { type: "passed", label: "Passed signals" } : { type: "manual", label: "Tracked in Traction" },
    owner,
    addedOn: new Date(`${t.addedOn} 09:00`).toISOString(),
    inFirstSignal: false,
    signalScore: t.score ?? undefined,
    passed: passed ? { by: owner, on: t.addedOn, signalType: "Talent" } : undefined,
  };
  return {
    event: { id: `tr-${t.id}`, type: "move", subtype, personId: t.id, occurredAt: iso, summary, detail: { before: EMPTY, after } },
    person,
    changed: [],
    category: started || joined || left ? "job" : "profile",
    platform: "LinkedIn",
    summary,
    origin: "traction",
    note,
  };
}

/** Scout's own changes plus Traction's people, newest first. */
export function allScoutChanges(): ScoutChange[] {
  const traction = [...PASSED_SIGNALS.map((t) => fromTraction(t, true)), ...TRACKED_PEOPLE.map((t) => fromTraction(t, false))];
  return [...scoutChanges(), ...traction].sort((a, b) => b.event.occurredAt.localeCompare(a.event.occurredAt));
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
export const SCOUT_PEOPLE: TrackedPerson[] = [...new Map(allScoutChanges().map((c) => [c.person.id, c.person])).values()];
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
