import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { removeSearch, stopWatching, type WatchMode, type Watchlist } from "../watchStore";
import { Avatar } from "./common";

export interface WatchRow {
  id: string;
  name: string;
  detail: string;
  /** Added from the prototype (vs. the demo list). */
  added?: boolean;
}

/** Everyone watched on one tab, with search and remove. Replaces the Manage Source pages. */
export function ManageWatchSheet({ mode, rows, searches, onClose, onToast }: { mode: WatchMode; rows: WatchRow[]; searches: Watchlist["searches"]; onClose: () => void; onToast: (t: string) => void }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => !q || r.name.toLowerCase().includes(q) || r.detail.toLowerCase().includes(q));
  const tab = mode === "scout" ? "Scout" : "Watcher";

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/25" onClick={onClose} />
      <aside role="dialog" aria-label={`Who you watch in ${tab}`} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] flex-col bg-white shadow-2xl dark:bg-neutral-950">
        <header className="border-b border-gray-100 p-5 dark:border-neutral-800">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Watching in {tab}</p>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">
                {rows.length} {rows.length === 1 ? "person" : "people"}
                {searches.length > 0 && ` · ${searches.length} saved ${searches.length === 1 ? "search" : "searches"}`}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <label className="mt-3 flex items-center gap-2 rounded-lg border border-gray-200 px-2.5 py-1.5 focus-within:border-gray-400 dark:border-neutral-700">
            <Search className="h-3.5 w-3.5 text-gray-400" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people or lists" className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100" />
          </label>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {searches.length > 0 && !q && (
            <ul className="divide-y divide-gray-100 border-b border-gray-100 dark:divide-neutral-800 dark:border-neutral-800">
              {searches.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    <Search className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-gray-900 dark:text-neutral-100">Sales Navigator search</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{s.list} · {s.owner} · new results are added as they appear</span>
                  </span>
                  <button type="button" onClick={() => { removeSearch(s.id); onToast("Removed the saved search."); }} className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-rose-600 dark:hover:bg-neutral-800">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
            {shown.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={r.name} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-gray-900 dark:text-neutral-100">
                    {r.name}
                    {r.added && <span className="ml-1.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">Added by you</span>}
                  </span>
                  <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{r.detail}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopWatching(r.id, mode);
                    onToast(`Stopped watching ${r.name} in ${tab}.`);
                  }}
                  className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-rose-600 dark:hover:bg-neutral-800"
                >
                  Remove
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-5 py-8 text-center text-sm text-gray-500">No one matches “{query}”.</li>}
          </ul>
        </div>
      </aside>
    </>
  );
}
