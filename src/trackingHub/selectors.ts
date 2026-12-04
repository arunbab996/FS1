import { isTracked, type TrackingPrefs } from "../tracking/store";
import { BASE_COMPANIES, BASE_EVENTS, BASE_PEOPLE, ME, SOURCES, investorPeople } from "./data";
import type { HubState } from "./store";
import type { EventTarget, Importance, TrackedCompany, TrackedPerson, TrackingEvent, TrackingSource } from "./types";

/**
 * Every derivation for Tracking lives here: who's tracked, importance, Second Look, Converging,
 * daily roll-ups, the feed, Worth a look and header counts. Components only render what these return.
 */

export interface Ctx {
  hub: HubState;
  prefs: TrackingPrefs;
  now?: number;
}

export type Range = "today" | "7d" | "30d";
export type OwnerFilter = "me" | "everyone";

const DAY = 86_400_000;

export function rangeStart(range: Range, now = Date.now()): number {
  if (range === "today") {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  return now - (range === "7d" ? 7 : 30) * DAY;
}

const time = (iso: string) => new Date(iso).getTime();

// ── People ───────────────────────────────────────────────────────────────

/** Every person we know about, tracked or not, with local edits applied. */
// Derived lists are rebuilt only when local state or investor tracking changes.
let memo: { hub: HubState; prefs: TrackingPrefs; people?: Map<string, TrackedPerson>; keys?: Set<string> } | null = null;
function cache(ctx: Ctx) {
  if (!memo || memo.hub !== ctx.hub || memo.prefs !== ctx.prefs) memo = { hub: ctx.hub, prefs: ctx.prefs };
  return memo;
}

export function peopleIndex(ctx: Ctx): Map<string, TrackedPerson> {
  const c = cache(ctx);
  if (c.people) return c.people;
  const map = new Map<string, TrackedPerson>();
  for (const p of [...BASE_PEOPLE, ...ctx.hub.added]) {
    const o = ctx.hub.overrides[p.id];
    const withList = o?.list ? { ...p, source: { type: "scout_list" as const, label: o.list } } : p;
    map.set(p.id, o ? { ...withList, ...o } : withList);
  }
  c.people = map;
  return map;
}

export function isPersonTracked(ctx: Ctx, p: TrackedPerson): boolean {
  if (p.investorId) return isTracked(ctx.prefs, { id: p.investorId, firmId: p.firmId!, name: p.name, title: "", handle: "" });
  return p.roles.length > 0 && !ctx.hub.untracked.includes(p.id);
}

/** Everyone currently tracked: talent and network, investors included when you track them. */
export function trackedPeople(ctx: Ctx): TrackedPerson[] {
  return [...peopleIndex(ctx).values()].filter((p) => isPersonTracked(ctx, p));
}

export function companies(): TrackedCompany[] {
  return BASE_COMPANIES;
}

export function allSources(ctx: Ctx): TrackingSource[] {
  return [...SOURCES, ...ctx.hub.addedSources];
}

export function isSourceActive(ctx: Ctx, sourceId: string): boolean {
  return ctx.hub.sourcesActive[sourceId] ?? true;
}

/** The source a person came in through, as a filterable label ("Investor firms" for all investors). */
export function sourceLabel(p: TrackedPerson): string {
  return p.source.type === "firm" ? "Investor firms" : p.source.type === "passed" ? "Passed signals" : p.source.label;
}

/** The key a person is known by as a target, so their follows and engagements line up. */
export function personKey(p: TrackedPerson): string {
  return p.fsPersonId ? `fs:${p.fsPersonId}` : p.id.startsWith("t-") || p.id.startsWith("n-") || p.id.startsWith("inv-") || p.id.startsWith("added-") ? `tr:${p.id}` : p.id;
}

function trackedKeys(ctx: Ctx): Set<string> {
  const c = cache(ctx);
  if (!c.keys) c.keys = new Set(trackedPeople(ctx).filter((p) => p.roles.includes("talent")).map(personKey));
  return c.keys;
}

export function isTargetTracked(ctx: Ctx, t: EventTarget): boolean {
  return trackedKeys(ctx).has(t.key);
}

// ── Events and importance ────────────────────────────────────────────────

const LEADER_TITLE = /founder|chief|\bc[tefop]o\b|ceo|cto|coo|cpo|cfo/i;

function rawImportance(ctx: Ctx, e: TrackingEvent): Importance {
  switch (e.type) {
    case "move":
      if (e.subtype === "started_company" || e.subtype === "stealth_or_exploring") return "high";
      if (e.subtype === "left_job") return e.detail.after.company ? "medium" : "high";
      if (e.subtype === "new_job") return "medium";
      if (e.subtype === "title_change") return LEADER_TITLE.test(e.detail.after.title) ? "medium" : "low";
      return "low";
    case "engagement":
    case "follow":
      return e.detail.target.inFirstSignal || isTargetTracked(ctx, e.detail.target) ? "low" : "medium";
    default:
      return "medium";
  }
}

/** A passed-signal person making a high or medium move: worth a second look. */
export function isSecondLook(ctx: Ctx, e: TrackingEvent, people = peopleIndex(ctx)): boolean {
  if (e.type !== "move") return false;
  const p = people.get(e.personId);
  return Boolean(p?.passed) && rawImportance(ctx, e) !== "low";
}

export function importance(ctx: Ctx, e: TrackingEvent, people = peopleIndex(ctx)): Importance {
  return isSecondLook(ctx, e, people) ? "high" : rawImportance(ctx, e);
}

const sourceIdByLabel = new Map(SOURCES.map((s) => [s.type === "passed" ? "Passed signals" : s.type === "firm" ? "Investor firms" : s.label, s.id]));

/**
 * Events from tracked people and companies, honouring each person's watch toggles and any source
 * that's been switched off.
 */
export function activeEvents(ctx: Ctx): TrackingEvent[] {
  const people = peopleIndex(ctx);
  return BASE_EVENTS.filter((e) => {
    if (e.type === "company_metric") return true;
    const p = people.get(e.personId);
    if (!p || !isPersonTracked(ctx, p)) return false;
    const sourceId = sourceIdByLabel.get(sourceLabel(p));
    if (sourceId && !isSourceActive(ctx, sourceId)) return false;
    if (e.type === "move") return p.watch.moves;
    if (e.type === "engagement") return p.watch.engagement;
    return p.watch.follows;
  });
}

// ── Converging ───────────────────────────────────────────────────────────

export interface Converging {
  key: string;
  target: EventTarget;
  actors: TrackedPerson[];
  channels: ("X" | "LinkedIn")[];
  latest: string;
}

/** Targets touched by 2+ distinct Network people in the window, across X follows and LinkedIn engagement. */
export function converging(ctx: Ctx, days = 7): Converging[] {
  const people = peopleIndex(ctx);
  const since = (ctx.now ?? Date.now()) - days * DAY;
  const groups = new Map<string, { target: EventTarget; actors: Set<string>; channels: Set<"X" | "LinkedIn">; latest: string }>();
  for (const e of activeEvents(ctx)) {
    if ((e.type !== "engagement" && e.type !== "follow") || time(e.occurredAt) < since) continue;
    const g = groups.get(e.detail.target.key) ?? { target: e.detail.target, actors: new Set(), channels: new Set(), latest: e.occurredAt };
    g.actors.add(e.personId);
    g.channels.add(e.type === "follow" ? "X" : "LinkedIn");
    if (e.occurredAt > g.latest) g.latest = e.occurredAt;
    groups.set(e.detail.target.key, g);
  }
  return [...groups.entries()]
    .filter(([, g]) => g.actors.size >= 2)
    .map(([key, g]) => ({ key, target: g.target, actors: [...g.actors].map((id) => people.get(id)!).filter(Boolean), channels: [...g.channels], latest: g.latest }))
    .sort((a, b) => b.actors.length - a.actors.length || b.channels.length - a.channels.length || b.latest.localeCompare(a.latest));
}

// ── Worth a look ─────────────────────────────────────────────────────────

export type Card =
  | { key: string; kind: "converging"; converging: Converging; person?: TrackedPerson }
  | { key: string; kind: "second_look" | "big_move"; event: Extract<TrackingEvent, { type: "move" }>; person: TrackedPerson };

export function worthALook(ctx: Ctx, range: Range, owner: OwnerFilter): Card[] {
  const people = peopleIndex(ctx);
  const since = Math.min(rangeStart(range, ctx.now), (ctx.now ?? Date.now()) - 7 * DAY);
  const mine = (p?: TrackedPerson) => owner === "everyone" || !p || p.owner === ME;
  const moves = activeEvents(ctx).filter((e): e is Extract<TrackingEvent, { type: "move" }> => e.type === "move" && time(e.occurredAt) >= since);

  const seen = new Set<string>();
  const secondLooks: Card[] = [];
  const bigMoves: Card[] = [];
  for (const e of moves) {
    const p = people.get(e.personId)!;
    if (seen.has(p.id) || !mine(p)) continue;
    if (isSecondLook(ctx, e, people)) {
      seen.add(p.id);
      secondLooks.push({ key: `sl:${e.id}`, kind: "second_look", event: e, person: p });
    } else if (e.subtype === "started_company" || e.subtype === "stealth_or_exploring") {
      seen.add(p.id);
      bigMoves.push({ key: `bm:${e.id}`, kind: "big_move", event: e, person: p });
    }
  }
  const talentByKey = new Map(trackedPeople(ctx).filter((p) => p.roles.includes("talent")).map((p) => [personKey(p), p]));
  const conv: Card[] = converging(ctx).map((c) => ({ key: `cv:${c.key}`, kind: "converging", converging: c, person: talentByKey.get(c.key) }));

  // Interleave so each kind shows: second looks lead, converging next, then big moves.
  const ordered: Card[] = [];
  const lists = [secondLooks, conv, bigMoves];
  for (let i = 0; ordered.length < 24 && lists.some((l) => l.length > i); i++) for (const l of lists) if (l[i]) ordered.push(l[i]);
  return ordered.filter((c) => !ctx.hub.dismissed.includes(c.key)).slice(0, 8);
}

// ── Feed ─────────────────────────────────────────────────────────────────

export type TypeFilter = "all" | "moves" | "engagement" | "follows" | "companies";

export interface FeedFilters {
  range: Range;
  owner: OwnerFilter;
  type: TypeFilter;
  notInFirstSignal: boolean;
  source: string;
  showMinor: boolean;
}

type MoveEvent = Extract<TrackingEvent, { type: "move" }>;
type NetEvent = Extract<TrackingEvent, { type: "engagement" | "follow" }>;
type MetricEvent = Extract<TrackingEvent, { type: "company_metric" }>;

export interface Rollup {
  key: string;
  actor: TrackedPerson;
  channel: "engagement" | "follow";
  events: NetEvent[];
  importance: Importance;
  at: string;
  breakdown: { founders: number; notInFirstSignal: number; alreadySignal: number; tracked: number };
  /** Targets in this roll-up that we already track as talent. */
  trackedTargets: string[];
}

export type FeedItem =
  | { kind: "move"; key: string; at: string; event: MoveEvent; person: TrackedPerson; importance: Importance; secondLook: boolean }
  | { kind: "rollup"; key: string; at: string; rollup: Rollup }
  | { kind: "minor"; key: string; at: string; entries: { key: string; at: string; summary: string; personId: string }[] }
  | { kind: "company"; key: string; at: string; event: MetricEvent; company: TrackedCompany };

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function rollupFor(ctx: Ctx, actor: TrackedPerson, channel: "engagement" | "follow", evs: NetEvent[]): Rollup {
  const people = peopleIndex(ctx);
  const tracked = trackedKeys(ctx);
  const targets = new Map(evs.map((e) => [e.detail.target.key, e.detail.target]));
  const list = [...targets.values()];
  const importanceOf = evs.some((e) => importance(ctx, e, people) === "medium") ? "medium" : "low";
  return {
    key: `ru:${actor.id}:${channel}:${dayKey(evs[0].occurredAt)}`,
    actor,
    channel,
    events: evs,
    importance: importanceOf,
    at: evs.reduce((max, e) => (e.occurredAt > max ? e.occurredAt : max), evs[0].occurredAt),
    breakdown: {
      founders: list.filter((t) => t.isFounder).length,
      notInFirstSignal: list.filter((t) => !t.inFirstSignal && !tracked.has(t.key)).length,
      alreadySignal: list.filter((t) => t.inFirstSignal).length,
      tracked: list.filter((t) => tracked.has(t.key)).length,
    },
    trackedTargets: list.filter((t) => tracked.has(t.key)).map((t) => t.key),
  };
}

export function feed(ctx: Ctx, f: FeedFilters): FeedItem[] {
  const people = peopleIndex(ctx);
  const tracked = trackedKeys(ctx);
  const since = rangeStart(f.range, ctx.now);
  const mine = (p: TrackedPerson | undefined) => f.owner === "everyone" || p?.owner === ME;
  const inSource = (p: TrackedPerson | undefined) => !f.source || (p && sourceLabel(p) === f.source);

  const items: FeedItem[] = [];
  const minor = new Map<string, Extract<FeedItem, { kind: "minor" }>["entries"]>();
  const addMinor = (at: string, entry: Extract<FeedItem, { kind: "minor" }>["entries"][number]) => {
    const k = dayKey(at);
    minor.set(k, [...(minor.get(k) ?? []), entry]);
  };
  const groups = new Map<string, { actor: TrackedPerson; channel: "engagement" | "follow"; events: NetEvent[] }>();

  for (const e of activeEvents(ctx)) {
    if (time(e.occurredAt) < since) continue;
    if (e.type === "company_metric") {
      if (f.type !== "all" && f.type !== "companies") continue;
      if (f.notInFirstSignal || f.source) continue;
      const company = BASE_COMPANIES.find((c) => c.id === e.companyId)!;
      if (f.owner === "me" && company.owner !== ME) continue;
      items.push({ kind: "company", key: e.id, at: e.occurredAt, event: e, company });
      continue;
    }
    const p = people.get(e.personId);
    if (!mine(p) || !inSource(p)) continue;
    if (e.type === "move") {
      if (f.type !== "all" && f.type !== "moves") continue;
      if (f.notInFirstSignal && p!.inFirstSignal) continue;
      const imp = importance(ctx, e, people);
      if (imp === "low" && !f.showMinor) {
        addMinor(e.occurredAt, { key: e.id, at: e.occurredAt, summary: e.summary, personId: e.personId });
        continue;
      }
      items.push({ kind: "move", key: e.id, at: e.occurredAt, event: e, person: p!, importance: imp, secondLook: isSecondLook(ctx, e, people) });
      continue;
    }
    const channel = e.type === "engagement" ? "engagement" : "follow";
    if (f.type !== "all" && f.type !== (channel === "engagement" ? "engagement" : "follows")) continue;
    if (f.notInFirstSignal && (e.detail.target.inFirstSignal || tracked.has(e.detail.target.key))) continue;
    const k = `${e.personId}|${channel}|${dayKey(e.occurredAt)}`;
    const g = groups.get(k) ?? { actor: p!, channel, events: [] };
    g.events.push(e);
    groups.set(k, g);
  }

  for (const g of groups.values()) {
    const rollup = rollupFor(ctx, g.actor, g.channel, g.events);
    if (rollup.importance === "low" && !f.showMinor) {
      const verb = g.channel === "follow" ? "followed" : "engaged with";
      const n = new Set(g.events.map((e) => e.detail.target.key)).size;
      addMinor(rollup.at, {
        key: rollup.key,
        at: rollup.at,
        summary: `**${g.actor.name}** ${verb} ${n === 1 ? `**${g.events[0].detail.target.name}**` : `${n} people you already know`}.`,
        personId: g.actor.id,
      });
      continue;
    }
    items.push({ kind: "rollup", key: rollup.key, at: rollup.at, rollup });
  }

  for (const [k, entries] of minor) {
    const at = entries.reduce((max, e) => (e.at > max ? e.at : max), entries[0].at);
    items.push({ kind: "minor", key: `minor:${k}`, at, entries: entries.sort((a, b) => b.at.localeCompare(a.at)) });
  }

  return items.sort((a, b) => b.at.localeCompare(a.at));
}

export function bucketOf(iso: string, now = Date.now()): string {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const t = time(iso);
  if (t >= start.getTime()) return "Today";
  if (t >= start.getTime() - DAY) return "Yesterday";
  if (t >= start.getTime() - 6 * DAY) return "This week";
  return "Earlier";
}

// ── Header counts ────────────────────────────────────────────────────────

export function headerCounts(ctx: Ctx, range: Range, owner: OwnerFilter) {
  const people = peopleIndex(ctx);
  const tracked = trackedPeople(ctx).filter((p) => owner === "everyone" || p.owner === ME);
  const weekAgo = (ctx.now ?? Date.now()) - 7 * DAY;
  const updates = activeEvents(ctx).filter((e) => {
    if (time(e.occurredAt) < weekAgo) return false;
    if (owner === "me" && e.type !== "company_metric" && people.get(e.personId)?.owner !== ME) return false;
    return importance(ctx, e, people) !== "low";
  }).length;
  return {
    people: tracked.length,
    companies: BASE_COMPANIES.filter((c) => owner === "everyone" || c.owner === ME).length,
    updatesThisWeek: updates,
    worthALook: worthALook(ctx, range, owner).length,
  };
}

// ── Per person ───────────────────────────────────────────────────────────

/** Everything about one person, newest first: their own moves and, for Network people, their activity. */
export function personEvents(_ctx: Ctx, personId: string): TrackingEvent[] {
  return BASE_EVENTS.filter((e) => e.type !== "company_metric" && e.personId === personId);
}

export function personMoves(ctx: Ctx, personId: string): MoveEvent[] {
  return personEvents(ctx, personId).filter((e): e is MoveEvent => e.type === "move");
}

/** A Network person's activity, rolled up per day and channel. */
export function personRollups(ctx: Ctx, personId: string): Rollup[] {
  const actor = peopleIndex(ctx).get(personId);
  if (!actor) return [];
  const groups = new Map<string, NetEvent[]>();
  for (const e of personEvents(ctx, personId)) {
    if (e.type !== "engagement" && e.type !== "follow") continue;
    const k = `${e.type}|${dayKey(e.occurredAt)}`;
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return [...groups.values()].map((evs) => rollupFor(ctx, actor, evs[0].type === "follow" ? "follow" : "engagement", evs)).sort((a, b) => b.at.localeCompare(a.at));
}

/** Who a Network person engaged with or followed most in the window. */
export function topTargets(ctx: Ctx, personId: string, days = 30, limit = 5): { target: EventTarget; count: number }[] {
  const since = (ctx.now ?? Date.now()) - days * DAY;
  const counts = new Map<string, { target: EventTarget; count: number }>();
  for (const e of personEvents(ctx, personId)) {
    if ((e.type !== "engagement" && e.type !== "follow") || time(e.occurredAt) < since) continue;
    const c = counts.get(e.detail.target.key) ?? { target: e.detail.target, count: 0 };
    c.count += 1;
    counts.set(e.detail.target.key, c);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

export function activityVolume(ctx: Ctx, personId: string, days = 30): number {
  const since = (ctx.now ?? Date.now()) - days * DAY;
  return personEvents(ctx, personId).filter((e) => e.type !== "move" && time(e.occurredAt) >= since).length;
}

/** Network people who followed or engaged with this person recently. */
export function payingAttention(ctx: Ctx, person: TrackedPerson, days = 30): { actor: TrackedPerson; channel: "X" | "LinkedIn"; at: string }[] {
  const key = personKey(person);
  const people = peopleIndex(ctx);
  const since = (ctx.now ?? Date.now()) - days * DAY;
  const byActor = new Map<string, { actor: TrackedPerson; channel: "X" | "LinkedIn"; at: string }>();
  for (const e of BASE_EVENTS) {
    if ((e.type !== "engagement" && e.type !== "follow") || e.detail.target.key !== key || time(e.occurredAt) < since) continue;
    const actor = people.get(e.personId);
    if (!actor || byActor.has(actor.id)) continue;
    byActor.set(actor.id, { actor, channel: e.type === "follow" ? "X" : "LinkedIn", at: e.occurredAt });
  }
  return [...byActor.values()].sort((a, b) => b.at.localeCompare(a.at));
}

/** The latest move for a person, for the People table. */
export function latestMove(ctx: Ctx, personId: string): { event: MoveEvent; importance: Importance } | undefined {
  const event = personMoves(ctx, personId)[0];
  return event ? { event, importance: importance(ctx, event) } : undefined;
}

export { investorPeople };
