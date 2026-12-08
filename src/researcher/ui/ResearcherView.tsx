import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { RESEARCHERS } from "../load";
import { TIERS, TIER_LABEL, type Country, type Tier } from "../types";
import { QUICK_VIEWS, passes, sortRows, type SortKey, type ViewState } from "../view";
import { RowSkeleton } from "./bits";
import { ResearcherDrawer } from "./ResearcherDrawer";
import { ResearcherRow } from "./ResearcherRow";

const PAGE = 100;
const START: ViewState = { country: null, tier: null, q: "", quick: null, showFlagged: false };

const seg = (on: boolean) =>
  `cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium ${
    on ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-950 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
  }`;
const chip = (on: boolean) =>
  `inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
    on
      ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600"
  }`;
const count = (on: boolean) => `tabular-nums ${on ? "opacity-70" : "text-gray-400 dark:text-neutral-500"}`;

export function ResearcherView() {
  const [v, setV] = useState<ViewState>(START);
  const [sort, setSort] = useState<SortKey>("rank");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const set = (patch: Partial<ViewState>) => {
    setV((cur) => ({ ...cur, ...patch }));
    setLimit(PAGE);
  };

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 350);
    return () => clearTimeout(t);
  }, []);

  const rows = useMemo(() => sortRows(RESEARCHERS.filter((r) => passes(r, v)), sort), [v, sort]);
  const countryCounts = useMemo(() => {
    const base = RESEARCHERS.filter((r) => passes(r, v, ["country"]));
    return { all: base.length, SG: base.filter((r) => r.country === "SG").length, AU: base.filter((r) => r.country === "AU").length };
  }, [v]);
  const tierCounts = useMemo(() => {
    const base = RESEARCHERS.filter((r) => passes(r, v, ["tier"]));
    return { all: base.length, ...Object.fromEntries(TIERS.map((t) => [t, base.filter((r) => r.tier === t).length])) } as Record<Tier | "all", number>;
  }, [v]);
  const quickCounts = useMemo(() => {
    const base = RESEARCHERS.filter((r) => passes(r, v, ["quick"]));
    return Object.fromEntries(QUICK_VIEWS.map((q) => [q.id, base.filter(q.test).length]));
  }, [v]);
  const flaggedCount = useMemo(() => RESEARCHERS.filter((r) => r.check_profile || r.possible_duplicate).length, []);

  const open = openId ? RESEARCHERS.find((r) => r.author_id === openId) : undefined;
  const filtersOn = v.country || v.tier || v.q.trim() || v.quick || v.showFlagged;
  const quick = QUICK_VIEWS.find((q) => q.id === v.quick);

  return (
    <main className="relative flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-950">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_15%_0%,rgba(147,197,253,0.18),transparent),radial-gradient(50%_100%_at_85%_0%,rgba(253,186,116,0.14),transparent)]" />
      <header className="relative mx-auto flex w-full max-w-[1120px] shrink-0 flex-wrap items-end justify-between gap-4 px-10 pt-8 pb-4">
        <div>
          <h1 className="flex items-baseline gap-2.5 text-[26px] font-medium tracking-tight text-gray-950 dark:text-neutral-50">
            Researchers
            <span className="text-sm font-normal text-gray-400 tabular-nums">{RESEARCHERS.length.toLocaleString("en-US")}</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">Top AI researchers with a nexus to our markets</p>
        </div>
        <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-neutral-800" role="group" aria-label="Country">
          {(
            [
              [null, "All", countryCounts.all],
              ["SG", "Singapore", countryCounts.SG],
              ["AU", "Australia", countryCounts.AU],
            ] as [Country | null, string, number][]
          ).map(([c, label, n]) => (
            <button key={label} type="button" aria-pressed={v.country === c} onClick={() => set({ country: c })} className={seg(v.country === c)}>
              {label} <span className="ml-1 text-xs font-normal text-gray-400 tabular-nums">{n}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1120px] px-10 pb-16">
          <div className="sticky top-0 z-20 -mx-2 space-y-2.5 bg-white/95 px-2 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/95">
            {/* Lanes, flagged toggle, sort */}
            <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lane">
              <button type="button" aria-pressed={!v.tier} onClick={() => set({ tier: null })} className={chip(!v.tier)}>
                All <span className={count(!v.tier)}>{tierCounts.all}</span>
              </button>
              {TIERS.map((t) => (
                <button key={t} type="button" aria-pressed={v.tier === t} onClick={() => set({ tier: v.tier === t ? null : t })} className={chip(v.tier === t)}>
                  {TIER_LABEL[t]} <span className={count(v.tier === t)}>{tierCounts[t]}</span>
                </button>
              ))}
            </div>
              <div className="ml-auto flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-600 select-none dark:text-neutral-300" title={`${flaggedCount} profiles look merged or duplicated`}>
                  <span className="relative inline-flex">
                    <input type="checkbox" role="switch" checked={v.showFlagged} onChange={(e) => set({ showFlagged: e.target.checked })} className="peer sr-only" />
                    <span className="h-4 w-7 rounded-full bg-gray-200 transition-colors peer-checked:bg-gray-900 peer-focus-visible:ring-2 peer-focus-visible:ring-gray-400 dark:bg-neutral-700 dark:peer-checked:bg-neutral-100" />
                    <span className="absolute top-0.5 left-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform peer-checked:translate-x-3 dark:peer-checked:bg-neutral-950" />
                  </span>
                  Show flagged profiles
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
                  Sort
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as SortKey);
                      setLimit(PAGE);
                    }}
                    className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-medium text-gray-800 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                  >
                    <option value="rank">Rank (within lane)</option>
                    <option value="cites">Citations last year</option>
                    <option value="h">h-index</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Search, quick views, flagged, sort */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex w-full items-center sm:w-[260px]">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="search"
                  value={v.q}
                  onChange={(e) => set({ q: e.target.value })}
                  placeholder="Search name, institution, lab, topic"
                  aria-label="Search researchers"
                  className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
              </label>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick views">
                {QUICK_VIEWS.map((q) => {
                  const on = v.quick === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ quick: on ? null : q.id })}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                        on ? "bg-sky-600 text-white dark:bg-sky-500" : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                      }`}
                    >
                      {q.label} <span className={`tabular-nums ${on ? "opacity-80" : "text-gray-400"}`}>{quickCounts[q.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_76px_112px] gap-4 border-b border-gray-100 bg-gray-50/60 px-4 py-2 text-[11px] font-medium text-gray-500 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400">
              <span>Researcher</span>
              <span>Institution</span>
              <span>Topics</span>
              <span className="text-right">Citations</span>
              <span className="text-right">Investor tracking</span>
            </div>
            {loading ? (
              <div aria-busy="true" aria-label="Loading researchers">
                {Array.from({ length: 12 }, (_, i) => (
                  <RowSkeleton key={i} />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-gray-800 dark:text-neutral-100">{quick && !v.q.trim() ? quick.empty : "No results"}</p>
                {filtersOn && (
                  <button type="button" onClick={() => set(START)} className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                    <X className="h-3.5 w-3.5" /> Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {rows.slice(0, limit).map((r) => (
                  <ResearcherRow key={r.author_id} r={r} active={r.author_id === openId} onOpen={() => setOpenId(r.author_id)} />
                ))}
                {rows.length > limit && (
                  <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full cursor-pointer border-t border-gray-100 py-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900">
                    Show more · {Math.min(limit, rows.length)} of {rows.length}
                  </button>
                )}
              </>
            )}
          </div>
          {!loading && rows.length > 0 && rows.length <= limit && (
            <p className="mt-3 text-center text-xs text-gray-400 tabular-nums">
              {rows.length} {rows.length === 1 ? "researcher" : "researchers"}
              {!v.showFlagged && ` · ${flaggedCount} flagged profiles hidden`}
            </p>
          )}
        </div>
      </div>

      {open && <ResearcherDrawer r={open} onClose={() => setOpenId(null)} />}
    </main>
  );
}
