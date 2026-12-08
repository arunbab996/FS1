import { Compass, Flame, PanelRightOpen, UserCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ME } from "../../trackingHub/data";
import { NO_FILTERS, activeCount, matches, type Filters } from "../filters";
import { heatMap, teamFormingWith } from "../heat";
import { BY_ID, RESEARCHERS } from "../load";
import { claim, hide, ownerOf, stageOf, unhide, useResearcherState } from "../store";
import { STAGES, type Researcher } from "../types";
import { FilterBar } from "./FilterBar";
import { ProfileDrawer, ProfilePage } from "./ResearcherProfile";
import { ResearcherRow } from "./ResearcherRow";
import { RowSkeleton } from "./bits";
import { WhosCircling } from "./WhosCircling";
import { circlingFirms } from "../circling";

type Tab = "heating" | "explore" | "mine";
type Sort = "heat" | "citations" | "velocity" | "recent";

const SORTS: { id: Sort; label: string }[] = [
  { id: "heat", label: "Heat" },
  { id: "citations", label: "Citations" },
  { id: "velocity", label: "Citation velocity" },
  { id: "recent", label: "Recently added" },
];

const RAIL_KEY = "fs_researcher_rail_collapsed";
const readRail = () => {
  try {
    return localStorage.getItem(RAIL_KEY) === "true";
  } catch {
    return false;
  }
};

interface Toast {
  text: string;
  undo?: () => void;
}

export function ResearcherView() {
  const now = useMemo(() => Date.now(), []);
  const s = useResearcherState();
  const heats = useMemo(() => heatMap(RESEARCHERS, now), [now]);
  const [tab, setTab] = useState<Tab>("heating");
  const [sort, setSort] = useState<Sort>("heat");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [loading, setLoading] = useState(true);
  const [railCollapsed, setRailCollapsed] = useState(readRail);
  const [openId, setOpenId] = useState<string | null>(null);
  const [focusNotes, setFocusNotes] = useState(false);
  const [pageId, setPageId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [showHidden, setShowHidden] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const toggleRail = (v: boolean) => {
    setRailCollapsed(v);
    try {
      localStorage.setItem(RAIL_KEY, String(v));
    } catch {
      /* fine: just not remembered */
    }
  };

  const hidden = useMemo(() => new Set(s.hidden), [s.hidden]);
  const visible = useMemo(() => RESEARCHERS.filter((r) => !hidden.has(r.id)), [hidden]);
  const heating = useMemo(() => visible.filter((r) => heats.get(r.id)!.band !== "Cool"), [visible, heats]);
  const mine = useMemo(() => visible.filter((r) => ownerOf(s, r.id) === ME), [visible, s]);
  const firms = useMemo(() => circlingFirms(visible, now), [visible, now]);

  const base = tab === "heating" ? heating : tab === "mine" ? mine : visible;
  const rows = useMemo(() => {
    const out = base.filter((r) => matches(r, filters, { owner: ownerOf(s, r.id), stage: stageOf(s, r.id) }, now));
    const score = (r: Researcher) =>
      tab !== "explore" || sort === "heat"
        ? heats.get(r.id)!.raw
        : sort === "citations"
          ? r.metrics.citations
          : sort === "velocity"
            ? r.metrics.citation_velocity_12m
            : Date.parse(r.added_at ?? r.last_checked_at);
    return out.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  }, [base, filters, s, now, tab, sort, heats]);

  const openDrawer = useCallback((id: string, notes = false) => {
    setFocusNotes(notes);
    setOpenId(id);
  }, []);

  const renderRow = (r: Researcher) => {
    const owner = ownerOf(s, r.id);
    return (
      <ResearcherRow
        key={r.id}
        r={r}
        heat={heats.get(r.id)!}
        owner={owner}
        stage={stageOf(s, r.id)}
        team={teamFormingWith(r, heats, BY_ID)}
        isMine={owner === ME}
        now={now}
        onOpen={() => openDrawer(r.id)}
        onClaim={() => {
          claim(r.id, ME);
          setToast({ text: `Claimed ${r.name}. They're in My researchers.` });
        }}
        onSendToSignals={() => setToast({ text: `Sent ${r.name} to Equity Signals.` })}
        onAddNote={() => openDrawer(r.id, true)}
        onHide={() => {
          hide(r.id);
          setToast({ text: `Hid ${r.name}.`, undo: () => unhide(r.id) });
        }}
      />
    );
  };

  const filtered = activeCount(filters) > 0;
  const empty =
    filtered && base.length > 0 ? (
      <div className="flex flex-col items-center gap-1 py-14 text-center">
        <p className="text-sm font-medium text-gray-800 dark:text-neutral-100">No researchers match these filters</p>
        <button type="button" onClick={() => setFilters(NO_FILTERS)} className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
          Clear filters
        </button>
      </div>
    ) : (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <p className="max-w-sm text-sm text-gray-600 dark:text-neutral-300">
          {tab === "heating"
            ? "Nothing heating up this week. Browse Explore to start relationships early."
            : tab === "mine"
              ? "You haven't claimed anyone yet. Claim a researcher from Heating up or Explore and they'll show here, grouped by stage."
              : "No researchers to show."}
        </p>
        {tab !== "explore" && (
          <button type="button" onClick={() => setTab("explore")} className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900">
            Go to Explore
          </button>
        )}
      </div>
    );

  const listHead = (
    <div className="flex items-center gap-1.5 border-b border-gray-100 bg-gray-50/60 px-4 py-2 text-[11px] font-medium text-gray-500 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400">
      <span className="ml-[42px] flex-1">Researcher · why now</span>
      <span className="w-[46px] text-center">Heat</span>
      <span className="w-[64px] text-center">Owner</span>
      <span className="hidden w-[88px] lg:block">Stage</span>
      <span className="w-[56px]" />
      <span className="w-[60px]" />
      <span className="w-7" />
    </div>
  );

  const card = "overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-950";
  const pageR = pageId ? BY_ID.get(pageId) : undefined;
  const openR = openId ? BY_ID.get(openId) : undefined;

  const list = loading ? (
    <div className={card} aria-busy="true" aria-label="Loading researchers">
      {Array.from({ length: 8 }, (_, i) => (
        <RowSkeleton key={i} />
      ))}
    </div>
  ) : rows.length === 0 ? (
    <div className={card}>{empty}</div>
  ) : tab === "mine" ? (
    <div className="space-y-4">
      {STAGES.map((st) => {
        const group = rows.filter((r) => stageOf(s, r.id) === st);
        if (!group.length) return null;
        return (
          <section key={st}>
            <h2 className="mb-1.5 flex items-center gap-2 px-1 text-xs font-semibold text-gray-500 dark:text-neutral-400">
              {st} <span className="font-normal text-gray-400">{group.length}</span>
            </h2>
            <div className={card}>{group.map(renderRow)}</div>
          </section>
        );
      })}
    </div>
  ) : (
    <div className={card}>
      {listHead}
      {rows.map(renderRow)}
    </div>
  );

  const tabs = [
    { id: "heating" as const, label: "Heating up", icon: Flame, n: heating.length },
    { id: "explore" as const, label: "Explore", icon: Compass, n: visible.length },
    { id: "mine" as const, label: "My researchers", icon: UserCheck, n: mine.length },
  ];

  return (
    <main className="relative flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-950">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_15%_0%,rgba(147,197,253,0.18),transparent),radial-gradient(50%_100%_at_85%_0%,rgba(253,186,116,0.14),transparent)]" />
      {pageR ? (
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <ProfilePage r={pageR} heat={heats.get(pageR.id)!} heats={heats} byId={BY_ID} now={now} onOpenResearcher={(id) => setPageId(id)} onBack={() => setPageId(null)} />
        </div>
      ) : (
        <>
          <header className="relative mx-auto flex w-full max-w-[1120px] shrink-0 flex-wrap items-end justify-between gap-4 px-10 pt-8 pb-4">
            <div>
              <h1 className="flex items-baseline gap-2.5 text-[26px] font-medium tracking-tight text-gray-950 dark:text-neutral-50">
                Researchers
                <span className="text-sm font-normal text-gray-400 tabular-nums">{visible.length} tracked</span>
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">Who to get to know this week, and why now. Catch researchers as they heat up, or start relationships early.</p>
            </div>
            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-neutral-800" role="tablist">
              {tabs.map(({ id, label, icon: Icon, n }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium ${
                    tab === id ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-950 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  <span className="text-xs font-normal text-gray-400 tabular-nums">{n}</span>
                </button>
              ))}
            </div>
          </header>

          <div className="relative min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1120px] px-10 pb-16">
              <div className="sticky top-0 z-20 -mx-2 mb-3 bg-white/95 px-2 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/95">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <FilterBar all={RESEARCHERS} value={filters} onChange={setFilters} />
                  </div>
                  {tab === "heating" && railCollapsed && (
                    <button type="button" onClick={() => toggleRail(false)} className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900">
                      <PanelRightOpen className="h-3.5 w-3.5" /> Who's circling
                    </button>
                  )}
                </div>
                {tab === "explore" && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 dark:text-neutral-400">
                    Sort by
                    <div className="inline-flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-neutral-800" role="group" aria-label="Sort">
                      {SORTS.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          aria-pressed={sort === o.id}
                          onClick={() => setSort(o.id)}
                          className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium ${sort === o.id ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-700 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"}`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {tab === "heating" && !railCollapsed ? (
                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
                  {list}
                  <div className="lg:sticky lg:top-24">
                    <WhosCircling firms={firms} active={filters.firm} onPick={(firm) => setFilters({ ...filters, firm })} onCollapse={() => toggleRail(true)} />
                  </div>
                </div>
              ) : (
                list
              )}

              {tab === "explore" && s.hidden.length > 0 && !loading && (
                <div className="mt-4 text-xs text-gray-500 dark:text-neutral-400">
                  <button type="button" onClick={() => setShowHidden((v) => !v)} className="cursor-pointer font-medium hover:text-gray-900 dark:hover:text-neutral-100">
                    {s.hidden.length} hidden · {showHidden ? "Collapse" : "Show"}
                  </button>
                  {showHidden && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {s.hidden.map((id) => (
                        <li key={id} className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 py-0.5 pr-1 pl-2.5 dark:bg-neutral-800">
                          {BY_ID.get(id)?.name ?? id}
                          <button type="button" onClick={() => unhide(id)} className="cursor-pointer rounded-full px-1.5 font-medium text-blue-600 hover:bg-white dark:text-blue-400 dark:hover:bg-neutral-700">
                            Unhide
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {openR && !pageR && (
        <ProfileDrawer
          r={openR}
          heat={heats.get(openR.id)!}
          heats={heats}
          byId={BY_ID}
          now={now}
          focusNotes={focusNotes}
          onOpenResearcher={(id) => openDrawer(id)}
          onClose={() => setOpenId(null)}
          onFullPage={() => {
            setPageId(openR.id);
            setOpenId(null);
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-gray-950 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-950">
          {toast.text}
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="cursor-pointer font-semibold text-sky-300 hover:text-sky-200 dark:text-sky-700"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </main>
  );
}
