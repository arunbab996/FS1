import { useSyncExternalStore } from "react";

/**
 * Researchers someone has tracked from the Evertrace view, by id → ISO date.
 * Kept in this browser only (prototype); a real build would write this to the database.
 */
const KEY = "fs_researcher_tracked_v1";

function read(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

let state = read();
const subs = new Set<() => void>();
function set(next: Record<string, string>) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: keep it in memory */
  }
  subs.forEach((f) => f());
}

export const track = (id: string) => set({ ...state, [id]: new Date().toISOString() });
export function untrack(id: string) {
  const next = { ...state };
  delete next[id];
  set(next);
}

export const useTracked = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
