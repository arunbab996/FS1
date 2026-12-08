import { useSyncExternalStore } from "react";
import { OWNERS } from "../trackingHub/data";
import { RESEARCHERS } from "./load";
import type { Stage } from "./types";

/**
 * What the team has done with researchers: claims (owner), relationship stage, notes and hides.
 * No backend: kept in localStorage (wrapped in try/catch) so it survives a reload.
 */
export interface Note {
  id: string;
  text: string;
  author: string;
  at: string;
}

export interface ResearcherState {
  owners: Record<string, string>;
  stages: Record<string, Stage>;
  notes: Record<string, Note[]>;
  hidden: string[];
}

const KEY = "fs_researchers_v1";
/**
 * Demo starting point: a few researchers already claimed by teammates, so the Owner filter
 * and "Unclaimed" mean something on first load. Nothing is claimed by the current user.
 */
function seed(): ResearcherState {
  const owners: Record<string, string> = {};
  const stages: Record<string, Stage> = {};
  const teammates = OWNERS.slice(1);
  const seededStages: Stage[] = ["Met", "Nurturing", "Reached out", "Met", "Nurturing"];
  RESEARCHERS.filter((_, i) => i % 8 === 5).forEach((r, i) => {
    owners[r.id] = teammates[i % teammates.length];
    stages[r.id] = seededStages[i % seededStages.length];
  });
  return { owners, stages, notes: {}, hidden: [] };
}
const EMPTY: ResearcherState = seed();

function load(): ResearcherState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ResearcherState>;
      return { owners: parsed.owners ?? {}, stages: parsed.stages ?? {}, notes: parsed.notes ?? {}, hidden: parsed.hidden ?? [] };
    }
  } catch {
    /* unreadable or blocked storage: start fresh */
  }
  return EMPTY;
}

let state = load();
const listeners = new Set<() => void>();

function set(next: ResearcherState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: changes last for this visit */
  }
  listeners.forEach((l) => l());
}

export function useResearcherState(): ResearcherState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const stageOf = (s: ResearcherState, id: string): Stage => s.stages[id] ?? "Not contacted";
export const ownerOf = (s: ResearcherState, id: string): string | null => s.owners[id] ?? null;

/** Claiming sets the owner only; the stage stays where it is ("Not contacted" by default). */
export function claim(id: string, owner: string) {
  set({ ...state, owners: { ...state.owners, [id]: owner } });
}

export function unclaim(id: string) {
  const owners = { ...state.owners };
  delete owners[id];
  set({ ...state, owners });
}

export function setStage(id: string, stage: Stage) {
  set({ ...state, stages: { ...state.stages, [id]: stage } });
}

export function addNote(id: string, text: string, author: string) {
  const note: Note = { id: `n-${Date.now()}`, text, author, at: new Date().toISOString() };
  set({ ...state, notes: { ...state.notes, [id]: [note, ...(state.notes[id] ?? [])] } });
}

export function hide(id: string) {
  if (!state.hidden.includes(id)) set({ ...state, hidden: [...state.hidden, id] });
}

export function unhide(id: string) {
  set({ ...state, hidden: state.hidden.filter((h) => h !== id) });
}
