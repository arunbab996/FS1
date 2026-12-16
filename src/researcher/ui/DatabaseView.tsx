import { ArrowDownUp, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { TIER_LABEL, type Country, type Researcher } from "../types";
import { METRICS, NO_FILTERS, ROW_GRID, SENIORITY_LABEL, SIGNALS, clearPanel, metricRanges, panelCount, passes, rangeLabel, sortRows, type Filters, type SortKey } from "../view";
import { RowSkeleton } from "./bits";
import { FilterPanel } from "./FilterPanel";
import { ResearcherRow } from "./ResearcherRow";

const PAGE = 100;

/** The watchlist: every researcher we follow, as a dense table with filters. */
export function DatabaseView({ all, country, openId, onOpen, onLockScroll }: { all: Researcher[]; country: Country | null; openId: string | null; onOpen: (id: string) => void; onLockScroll: (lock: boolean) => void }) {
  const [raw, setF] = useState<Filters>(NO_FILTERS);
  // Country is chosen in the page header and shared with the other views.
  const f = useMemo(() => ({ ...raw, country }), [raw, country]);
  const [sort, setSort] = useState<SortKey>("rank");
  const [limit, setLimit] = useState(PAGE);
  const [panel, setPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);

  const update = (next: Filters) => {
    setF(next);
    setLimit(PAGE);
  };
  const set = (patch: Partial<Filters>) => update({ ...f, ...patch });

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 350);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => onLockScroll(panel), [panel, onLockScroll]);
  useEffect(() => {
    if (!panel) return;
    const onDown = (e: MouseEvent) => panelRef.current && !panelRef.current.contains(e.target as Node) && setPanel(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  const rows = useMemo(() => sortRows(all.filter((r) => passes(r, f)), sort), [all, f, sort]);
  const nPanel = panelCount(f);

  const chips: { key: string; label: string; clear: () => void }[] = [
    ...f.tiers.map((t) => ({ key: `t${t}`, label: TIER_LABEL[t], clear: () => set({ tiers: f.tiers.filter((x) => x !== t) }) })),
    ...f.signals.map((s) => ({ key: `s${s}`, label: SIGNALS.find((x) => x.id === s)!.label, clear: () => set({ signals: f.signals.filter((x) => x !== s) }) })),
    ...f.seniority.map((s) => ({ key: `n${s}`, label: SENIORITY_LABEL[s], clear: () => set({ seniority: f.seniority.filter((x) => x !== s) }) })),
    ...f.institutions.map((i) => ({ key: `i${i}`, label: i, clear: () => set({ institutions: f.institutions.filter((x) => x !== i) }) })),
    ...f.topics.map((t) => ({ key: `p${t}`, label: `Topic: ${t}`, clear: () => set({ topics: f.topics.filter((x) => x !== t) }) })),
    ...metricRanges(f).map(([key, range]) => ({
      key: `m${key}`,
      label: rangeLabel(METRICS.find((m) => m.key === key)!, range),
      clear: () => {
        const metrics = { ...f.metrics };
        delete metrics[key];
        set({ metrics });
      },
    })),
  ];
  const anyFilter = nPanel > 0 || !!f.q.trim();

  return (
    <>
          {/* Toolbar */}
          <div className="sticky top-0 z-20 -mx-2 bg-white/95 px-2 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/95">
            <div className="flex items-center gap-2">
              <label className="relative flex flex-1 items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  value={f.q}
                  onChange={(e) => set({ q: e.target.value })}
                  placeholder="Search by name, institution, lab or topic"
                  aria-label="Search researchers"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
              </label>
              <div ref={panelRef} className="relative">
                <button
                  type="button"
                  aria-expanded={panel}
                  onClick={() => setPanel((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium ${
                    panel || nPanel
                      ? "border-gray-900 text-gray-950 dark:border-neutral-200 dark:text-neutral-50"
                      : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:text-neutral-200"
                  } bg-white dark:bg-neutral-900`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {nPanel > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-900 px-1.5 text-[11px] text-white dark:bg-neutral-100 dark:text-neutral-950">{nPanel}</span>}
                </button>
                {panel && <FilterPanel all={all} value={f} onChange={update} onClose={() => setPanel(false)} resultCount={rows.length} />}
              </div>
              <label className="relative inline-flex items-center">
                <ArrowDownUp className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                <select
                  value={sort}
                  aria-label="Sort"
                  onChange={(e) => {
                    setSort(e.target.value as SortKey);
                    setLimit(PAGE);
                  }}
                  className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-4 pl-9 text-sm font-medium text-gray-700 outline-none hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <option value="rank">Rank</option>
                  <option value="cites">Citations last year</option>
                  <option value="h">h-index</option>
                  <option value="added">Recently added</option>
                  <option value="updated">Recently updated</option>
                </select>
              </label>
            </div>
            {chips.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {chips.map((c) => (
                  <span key={c.key} className="inline-flex max-w-[280px] items-center gap-1 rounded-full bg-gray-100 py-0.5 pr-1 pl-2.5 text-xs font-medium text-gray-700 dark:bg-neutral-800 dark:text-neutral-200">
                    <span className="truncate">{c.label}</span>
                    <button type="button" aria-label={`Remove ${c.label}`} onClick={c.clear} className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-neutral-700">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button type="button" onClick={() => update(clearPanel(f))} className="cursor-pointer px-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100">
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* List */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-neutral-800">
            <div className={`${ROW_GRID} border-b border-gray-100 bg-gray-50/70 px-5 py-2 text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400`}>
              <span>Researcher</span>
              <span>Institution</span>
              <span>Topics</span>
              <span className="text-right">h-index</span>
              <span className="text-right whitespace-nowrap">Cites last yr</span>
              <span className="text-right">Added</span>
              <span className="text-right">Updated</span>
            </div>
            {loading ? (
              <div aria-busy="true" aria-label="Loading researchers">
                {Array.from({ length: 12 }, (_, i) => (
                  <RowSkeleton key={i} />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-gray-800 dark:text-neutral-100">No researchers match</p>
                <p className="text-sm text-gray-500 dark:text-neutral-400">Try fewer filters or a different search.</p>
                {anyFilter && (
                  <button type="button" onClick={() => update(NO_FILTERS)} className="mt-1 cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900">
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {rows.slice(0, limit).map((r, i) => (
                  <ResearcherRow key={r.author_id} r={r} index={i} active={r.author_id === openId} onOpen={() => onOpen(r.author_id)} />
                ))}
                {rows.length > limit && (
                  <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full cursor-pointer border-t border-gray-100 py-3 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900">
                    Show more · {limit} of {rows.length}
                  </button>
                )}
              </>
            )}
          </div>
          {!loading && rows.length > 0 && rows.length <= limit && (
            <p className="mt-3 text-center text-xs text-gray-400 tabular-nums">
              {rows.length} {rows.length === 1 ? "researcher" : "researchers"}
            </p>
          )}
    </>
  );
}
