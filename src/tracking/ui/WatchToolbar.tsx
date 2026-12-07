import { Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SCOUT_PEOPLE, WATCHER_PEOPLE, listOf, watchedSets } from "../scout";
import { stopWatching, useWatchlist, type WatchMode } from "../watchStore";
import { AddPeopleSheet } from "./AddPeopleSheet";
import { AddWatcherSheet } from "./AddWatcherSheet";
import { Avatar } from "./common";
import { ManageWatchSheet } from "./ManageWatchSheet";

/**
 * The top of Scout and Watcher: how many people you watch, "Add people" and "Manage", plus the
 * people you just added (they have no updates yet). Shared so both tabs work the same way.
 */
export function WatchToolbar({ mode, summary, lists, toast, onToast }: { mode: WatchMode; summary: ReactNode; lists: string[]; toast: string | null; onToast: (t: string) => void }) {
  const w = useWatchlist();
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState(false);
  const base = (mode === "scout" ? SCOUT_PEOPLE : WATCHER_PEOPLE).filter((p) => !w.removed[mode].includes(p.id));
  const added = w.added.filter((p) => p[mode]).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const searches = w.searches.filter((s) => s[mode]);
  const count = base.length + added.length;
  const allLists = [...new Set([...lists, ...w.added.map((p) => p.list), ...w.searches.map((s) => s.list)])].sort();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <p className="text-sm text-gray-500 dark:text-neutral-400">
          Watching <span className="font-medium text-gray-900 dark:text-neutral-100">{count} people</span>
          {searches.length > 0 && ` and ${searches.length} ${searches.length === 1 ? "search" : "searches"}`} {summary} ·{" "}
          <button type="button" onClick={() => setManaging(true)} className="cursor-pointer font-medium text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-neutral-100">
            Manage
          </button>
        </p>
        <button type="button" onClick={() => setAdding(true)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-900">
          <Plus className="h-4 w-4" /> Add people
        </button>
      </div>

      {added.length > 0 && (
        <section className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
          <p className="px-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            Just added · {mode === "scout" ? "their profile changes will show up below" : "their likes, comments and shares will show up below"}
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {added.map((p) => (
              <li key={p.id} className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pr-1.5 pl-1 dark:border-neutral-700 dark:bg-neutral-900">
                <Avatar name={p.name} size={22} />
                <span className="text-xs text-gray-800 dark:text-neutral-200">{p.name}</span>
                <span className="text-[11px] text-gray-400">{p.list}</span>
                <button type="button" aria-label={`Stop watching ${p.name}`} onClick={() => { stopWatching(p.id, mode); onToast(`Stopped watching ${p.name}.`); }} className="cursor-pointer rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-neutral-800">
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {adding && mode === "scout" && (
        <AddPeopleSheet
          watched={watchedSets(w)}
          lists={allLists}
          onClose={() => setAdding(false)}
          onDone={(msg) => {
            setAdding(false);
            onToast(msg);
          }}
        />
      )}
      {adding && mode === "watcher" && (
        <AddWatcherSheet
          watched={watchedSets(w).watcher}
          onClose={() => setAdding(false)}
          onDone={(msg, close) => {
            if (close) setAdding(false);
            onToast(msg);
          }}
        />
      )}
      {managing && (
        <ManageWatchSheet
          mode={mode}
          rows={[
            ...added.map((p) => ({ id: p.id, name: p.name, detail: `${p.list} · ${p.owner}`, added: true })),
            ...base.map((p) => ({ id: p.id, name: p.name, detail: `${listOf(p)} · ${p.owner}` })),
          ]}
          searches={searches}
          onClose={() => setManaging(false)}
          onToast={onToast}
        />
      )}
      <Toast text={toast} />
    </>
  );
}

function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div role="status" className="pointer-events-none fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-gray-950 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-900">
      {text}
    </div>
  );
}
