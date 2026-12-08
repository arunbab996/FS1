import { useEffect, type RefObject } from "react";

/** Close a popover on outside click or Escape. */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

export const menuPanel =
  "absolute z-30 mt-1 min-w-[180px] overflow-hidden rounded-xl border border-gray-200 bg-white py-1 text-sm shadow-lg dark:border-neutral-700 dark:bg-neutral-900";
export const menuItem =
  "flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-800";

