import { useSyncExternalStore } from "react";

/**
 * Demo switch for Scout's "Worth a look" and Watcher's "Getting attention". Off by default: the
 * sections don't show at all until it's turned on from the user menu. Remembered in this browser.
 */
const KEY = "fs_show_highlights";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
}

let value = read();

export function setShowHighlights(next: boolean) {
  value = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    /* private mode: still works for this visit */
  }
  listeners.forEach((l) => l());
}

export function useShowHighlights(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => value,
  );
}
