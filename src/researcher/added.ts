import { useMemo, useSyncExternalStore } from "react";
import { CANDIDATES, type Candidate } from "./evertrace";

/**
 * Researchers added by hand in Discover. Kept in this browser only (prototype);
 * a real build would save them to the database.
 */
const KEY = "fs_researcher_added_v1";

function read(): Candidate[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

let state = read();
const subs = new Set<() => void>();
function set(next: Candidate[]) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: keep it in memory */
  }
  subs.forEach((f) => f());
}

export const addCandidate = (c: Candidate) => set([c, ...state.filter((x) => x.author_id !== c.author_id)]);
export const removeCandidate = (id: string) => set(state.filter((x) => x.author_id !== id));

const useAdded = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );

/** Everyone in Discover: added by hand first, then Evertrace. */
export function useCandidates(): Candidate[] {
  const added = useAdded();
  return useMemo(() => [...added, ...CANDIDATES], [added]);
}
