import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_RANGE, inRange, rangePhrase, type DateRange } from "../dateRange";
import { DateFilter } from "./DateFilter";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { bucketOf } from "../../trackingHub/selectors";
import { SNAPSHOT_FIELDS } from "../../trackingHub/types";
import { Rich } from "../../trackingHub/ui/shared";
import { CATEGORY_LABEL, FIELD_LABEL, scoutChanges, type ScoutCategory, type ScoutChange } from "../scout";
import { timeAgo } from "../time";
import { useToast } from "../useToast";
import { useWatchlist } from "../watchStore";
import { Avatar } from "./common";
import { WatchToolbar } from "./WatchToolbar";

const CHANGES = scoutChanges();
const LISTS = [...new Set(CHANGES.map((c) => (c.person.source.type === "passed" ? "Passed signals" : c.person.source.label)))].sort();

/** Scout: profile changes on LinkedIn and X for the people we watch, with a Current vs Previous log. */
export function ScoutView({ onOpenProfile }: { onOpenProfile: (personId: string) => void }) {
  const [category, setCategory] = useState<ScoutCategory | "all">("all");
  const [list, setList] = useState("");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRange>(DEFAULT_RANGE);
  const [log, setLog] = useState<ScoutChange | null>(null);
  const [toast, showToast] = useToast();
  const watchlist = useWatchlist();
  const q = query.trim().toLowerCase();

  const shown = CHANGES.filter(
    (c) =>
      !watchlist.removed.scout.includes(c.person.id) &&
      inRange(c.event.occurredAt, range) &&
      (category === "all" || c.category === category) &&
      (!list || (c.person.source.type === "passed" ? "Passed signals" : c.person.source.label) === list) &&
      (!q || c.person.name.toLowerCase().includes(q)),
  );
  const buckets: [string, ScoutChange[]][] = [];
  for (const c of shown) {
    const b = bucketOf(c.event.occurredAt);
    const last = buckets[buckets.length - 1];
    if (last && last[0] === b) last[1].push(c);
    else buckets.push([b, [c]]);
  }

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <WatchToolbar mode="scout" summary={<>on LinkedIn and X · {shown.length} changes {rangePhrase(range)}</>} lists={LISTS} toast={toast} onToast={showToast} />
      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "job", "headline", "bio", "website"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${category === id ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}
            >
              {id === "all" ? "All" : id === "job" ? "Job changes" : CATEGORY_LABEL[id]}
            </button>
          ))}
          <select value={list} onChange={(e) => setList(e.target.value)} aria-label="Filter by list" className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            <option value="">All lists</option>
            {LISTS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateFilter value={range} onChange={setRange} />
          <label className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm focus-within:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900">
            <Search className="h-3.5 w-3.5 text-gray-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="w-40 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100" />
          </label>
        </div>
      </div>

      {buckets.map(([bucket, list]) => (
        <section key={bucket} className="mt-8">
          <h2 className="text-sm font-medium text-gray-950 dark:text-neutral-50">{bucket}</h2>
          <ul className="mt-2">
            {list.map((c) => (
              <li key={c.event.id} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-gray-50 dark:hover:bg-neutral-900">
                <Avatar name={c.person.name} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-gray-700 dark:text-neutral-300">
                    <Rich text={c.summary} /> <span className="text-gray-400 dark:text-neutral-500">· {timeAgo(c.event.occurredAt)}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
                      {c.platform === "X" ? <TwitterIcon className="h-2.5 w-2.5" /> : <LinkedinIcon className="h-2.5 w-2.5" />}
                      {c.platform}
                    </span>
                    {c.changed.map((f) => (
                      <span key={f} className="rounded-md bg-yellow-100 px-1.5 py-0.5 text-[11px] font-medium text-yellow-900 dark:bg-amber-500/15 dark:text-amber-200">
                        {FIELD_LABEL[f]}
                      </span>
                    ))}
                    <span className="truncate text-xs text-gray-500 dark:text-neutral-400">
                      {c.person.passed ? `Passed by ${c.person.passed.by}` : `${c.person.source.label} · ${c.person.owner}`}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {c.person.fsPersonId && (
                    <button type="button" onClick={() => onOpenProfile(c.person.fsPersonId!)} className="hidden cursor-pointer rounded-full border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-50 sm:inline dark:border-neutral-700 dark:text-neutral-300">
                      In FirstSignal
                    </button>
                  )}
                  <button type="button" onClick={() => setLog(c)} className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800">
                    View changes
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {shown.length === 0 && <p className="mt-10 text-center text-sm text-gray-500 dark:text-neutral-400">No profile changes match these filters.</p>}
      <p className="mt-10 text-xs text-gray-400 dark:text-neutral-500">Demo data, invented for the prototype.</p>

      {log && <ChangeLog change={log} onClose={() => setLog(null)} />}
    </div>
  );
}

/** Scout's Log: the profile now and before, side by side, changed fields highlighted. */
function ChangeLog({ change, onClose }: { change: ScoutChange; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const { before, after } = change.event.detail;
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <div role="dialog" aria-label={`Changes for ${change.person.name}`} className="fixed top-1/2 left-1/2 z-50 w-[min(760px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-2xl dark:bg-neutral-950">
        <header className="flex items-start gap-3 border-b border-gray-100 p-5 dark:border-neutral-800">
          <Avatar name={change.person.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-medium text-gray-950 dark:text-neutral-50">{change.person.name}</p>
            <p className="text-sm text-gray-600 dark:text-neutral-300">
              <Rich text={change.summary} /> <span className="text-gray-400">· {change.platform} · {timeAgo(change.event.occurredAt)} ago</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-5">
          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-800">
            <div className="grid grid-cols-[110px_1fr_1fr] bg-gray-50 text-xs font-medium text-gray-500 dark:bg-neutral-900 dark:text-neutral-400">
              <span className="px-3 py-2">Field</span>
              <span className="px-3 py-2">Current</span>
              <span className="px-3 py-2">Previous</span>
            </div>
            {SNAPSHOT_FIELDS.map(({ key, label }) => {
              const changed = before[key] !== after[key];
              return (
                <div key={key} className={`grid grid-cols-[110px_1fr_1fr] border-t border-gray-100 text-sm dark:border-neutral-800 ${changed ? "bg-yellow-100/80 dark:bg-amber-500/15" : ""}`}>
                  <span className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-neutral-400">{label}</span>
                  <span className={`px-3 py-2 ${changed ? "font-medium text-gray-950 dark:text-neutral-50" : "text-gray-700 dark:text-neutral-300"}`}>{after[key] || <em className="text-gray-400">empty</em>}</span>
                  <span className="px-3 py-2 text-gray-500 dark:text-neutral-400">{before[key] || <em className="text-gray-400">empty</em>}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-gray-400">Changed fields are highlighted.</p>
        </div>
      </div>
    </>
  );
}
