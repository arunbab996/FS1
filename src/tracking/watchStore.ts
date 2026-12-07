import { useSyncExternalStore } from "react";
import type { ParsedLine } from "../trackingHub/parseInput";

/**
 * Who you've added to Scout and Watcher from the prototype, and who you've stopped watching.
 * Saved in this browser, like Investor Tracking's choices.
 */
export type WatchMode = "scout" | "watcher";

export interface WatchedPerson {
  id: string;
  name: string;
  /** What we know from the pasted line. */
  linkedin?: string;
  xHandle?: string;
  headline?: string;
  scout: boolean;
  watcher: boolean;
  list: string;
  owner: string;
  country: string;
  /** Watcher only: which project this person feeds (e.g. Ecosystem, Lyra). */
  projectType?: string;
  /** Scout on LinkedIn: optional primary person and company this source is about. */
  primaryPerson?: string;
  primaryCompany?: string;
  /** Watcher: where this person comes from, e.g. "Square Peg, Lightspeed". */
  origin?: string;
  addedAt: string;
}

export interface Watchlist {
  added: WatchedPerson[];
  /** Saved Sales Navigator searches: each one brings in its results over time. */
  searches: { id: string; url: string; list: string; owner: string; country?: string; projectType?: string; primaryPerson?: string; primaryCompany?: string; addedAt: string; scout: boolean; watcher: boolean }[];
  /** Demo people you've stopped watching, per tab. */
  removed: { scout: string[]; watcher: string[] };
}

const KEY = "fs_watchlist_v1";
const EMPTY: Watchlist = { added: [], searches: [], removed: { scout: [], watcher: [] } };

function load(): Watchlist {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Watchlist) };
  } catch {
    // Storage blocked or corrupt: start empty for this visit.
  }
  return EMPTY;
}

let state = load();
const listeners = new Set<() => void>();

function save(next: Watchlist) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: changes still apply for this visit.
  }
  for (const l of listeners) l();
}

export function useWatchlist(): Watchlist {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function getWatchlist(): Watchlist {
  return state;
}

/** Add people, or turn on another tab for someone already added. */
export function addWatched(people: WatchedPerson[], searches: Watchlist["searches"] = []) {
  const byId = new Map(state.added.map((p) => [p.id, p]));
  for (const p of people) {
    const existing = byId.get(p.id);
    byId.set(p.id, existing ? { ...existing, scout: existing.scout || p.scout, watcher: existing.watcher || p.watcher } : p);
  }
  const removed = {
    scout: state.removed.scout.filter((id) => !people.some((p) => p.id === id && p.scout)),
    watcher: state.removed.watcher.filter((id) => !people.some((p) => p.id === id && p.watcher)),
  };
  save({ added: [...byId.values()], searches: [...state.searches, ...searches], removed });
}

/** Stop watching someone on one tab. Added people drop off entirely once neither tab watches them. */
export function stopWatching(id: string, mode: WatchMode) {
  const added = state.added
    .map((p) => (p.id === id ? { ...p, [mode]: false } : p))
    .filter((p) => p.scout || p.watcher);
  const removed = { ...state.removed, [mode]: [...new Set([...state.removed[mode], id])] };
  save({ ...state, added, removed });
}

export function removeSearch(id: string) {
  save({ ...state, searches: state.searches.filter((s) => s.id !== id) });
}

/** A stable id for a pasted profile, so pasting it twice doesn't add them twice. */
export function idFor(line: ParsedLine): string | null {
  if (line.kind === "linkedin") return `w-li-${line.slug.toLowerCase()}`;
  if (line.kind === "x") return `w-x-${line.handle.toLowerCase()}`;
  return null;
}
