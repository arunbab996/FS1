import { useSyncExternalStore } from "react";
import type { Role, TrackedPerson, TrackingSource, Watch } from "./types";

/**
 * Local, in-memory state for the Tracking prototype. Nothing here is saved: a reload starts fresh.
 * Investor tracking (which firms and investors you follow) is the one exception: it lives in
 * Investor Tracking's own store, which both views share.
 */
export interface HubState {
  /** People added through the Track dialog or one-click Track. */
  added: TrackedPerson[];
  /** Per-person edits: watch toggles, roles, owner, list. */
  overrides: Record<string, Partial<Pick<TrackedPerson, "watch" | "roles" | "owner">> & { list?: string }>;
  untracked: string[];
  /** Worth-a-look cards dismissed this session. */
  dismissed: string[];
  /** People sent to the Inbox from Tracking. */
  sent: string[];
  /** Sources added through the Track dialog (e.g. a Sales Nav search). */
  addedSources: TrackingSource[];
  sourcesActive: Record<string, boolean>;
}

let state: HubState = { added: [], overrides: {}, untracked: [], dismissed: [], sent: [], addedSources: [], sourcesActive: {} };
const listeners = new Set<() => void>();

function set(next: Partial<HubState>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

export function useHub(): HubState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function getHub(): HubState {
  return state;
}

export function addPeople(people: TrackedPerson[]) {
  const ids = new Set(people.map((p) => p.id));
  set({ added: [...state.added.filter((p) => !ids.has(p.id)), ...people], untracked: state.untracked.filter((id) => !ids.has(id)) });
}

export function addSource(source: TrackingSource) {
  set({ addedSources: [...state.addedSources, source] });
}

function override(id: string, patch: HubState["overrides"][string]) {
  set({ overrides: { ...state.overrides, [id]: { ...state.overrides[id], ...patch } } });
}

export function setWatch(id: string, watch: Watch) {
  override(id, { watch });
}

export function setRoles(id: string, roles: Role[]) {
  override(id, { roles });
}

export function setOwner(ids: string[], owner: string) {
  const overrides = { ...state.overrides };
  for (const id of ids) overrides[id] = { ...overrides[id], owner };
  set({ overrides });
}

export function addToList(ids: string[], list: string) {
  const overrides = { ...state.overrides };
  for (const id of ids) overrides[id] = { ...overrides[id], list };
  set({ overrides });
}

export function untrack(ids: string[]) {
  set({ untracked: [...new Set([...state.untracked, ...ids])] });
}

export function retrack(id: string) {
  set({ untracked: state.untracked.filter((x) => x !== id) });
}

export function dismissCard(key: string) {
  set({ dismissed: [...state.dismissed, key] });
}

export function markSent(id: string) {
  set({ sent: [...new Set([...state.sent, id])] });
}

export function setSourceActive(id: string, active: boolean) {
  set({ sourcesActive: { ...state.sourcesActive, [id]: active } });
}
