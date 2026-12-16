import { CircleHelp, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { buildActivity } from "../activity";
import { removeCandidate, useCandidates } from "../added";
import { asTracked } from "../evertrace";
import { LIST_IMPORTED_ON, RESEARCHERS } from "../load";
import { untrack, useTracked } from "../tracked";
import type { Country, Researcher } from "../types";
import "../researcher.css";
import { ActivityView } from "./ActivityView";
import type { Existing } from "./AddResearcherDialog";
import { CountrySelect } from "./CountrySelect";
import { DatabaseView } from "./DatabaseView";
import { EvertraceView, TrackButton } from "./EvertraceView";
import { HelpSheet } from "./HelpSheet";
import { ResearcherDrawer } from "./ResearcherDrawer";

type View = "activity" | "new" | "watchlist";

function countsOf(rows: { country: Country }[]): [Country, number][] {
  const m = new Map<Country, number>();
  for (const r of rows) m.set(r.country, (m.get(r.country) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}

/** Researchers: an activity feed, Discover (new researchers to review) and the watchlist. */
export function ResearcherView() {
  const tracked = useTracked();
  const candidates = useCandidates();
  const [view, setView] = useState<View>("activity");
  const [country, setCountry] = useState<Country | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [locked, setLocked] = useState(false);
  const lock = useCallback((v: boolean) => setLocked(v), []);

  // The watchlist is the ranked list plus anyone tracked from Discover.
  const base = useMemo(
    () => [...candidates.filter((c) => tracked[c.author_id]).map((c) => asTracked(c, tracked[c.author_id])), ...RESEARCHERS],
    [candidates, tracked],
  );
  const events = useMemo(() => buildActivity(base, tracked), [base, tracked]);
  // Added = when they joined the watchlist; Updated = their latest activity, else when added.
  const watchlist = useMemo(() => {
    const latest = new Map<string, string>();
    for (const e of events) if (!latest.has(e.authorId)) latest.set(e.authorId, e.at.toISOString());
    return base.map((r): Researcher => {
      const added = r.added_on ?? LIST_IMPORTED_ON;
      const seen = [r.updated_on, latest.get(r.author_id), added].filter(Boolean) as string[];
      return { ...r, added_on: added, updated_on: seen.sort().at(-1) };
    });
  }, [base, events]);

  const byId = useMemo(() => new Map<string, Researcher>([...candidates, ...watchlist].map((r) => [r.author_id, r])), [candidates, watchlist]);
  const open = openId ? byId.get(openId) : undefined;
  const candidate = openId ? candidates.find((c) => c.author_id === openId) : undefined;

  const inCountry = (r: { country: Country }) => !country || r.country === country;
  const reviewPool = candidates.filter((c) => !tracked[c.author_id]);
  const pool = view === "new" ? candidates : watchlist;
  const countries = useMemo(() => countsOf([...watchlist, ...candidates.filter((c) => !tracked[c.author_id])]).map(([c]) => c), [watchlist, candidates, tracked]);

  /** Is this person (by OpenAlex ID, or failing that by name) already here? */
  const existing = useCallback(
    (id: string, name: string): (Existing & { id: string }) | null => {
      const n = name.trim().toLowerCase();
      const hit = (id && byId.get(id)) || (n ? [...watchlist, ...candidates].find((r) => r.name.toLowerCase() === n) : undefined);
      if (!hit) return null;
      const inWatchlist = !candidates.some((c) => c.author_id === hit.author_id) || !!tracked[hit.author_id];
      return { id: hit.author_id, name: hit.name, where: inWatchlist ? "watchlist" : "discover" };
    },
    [byId, watchlist, candidates, tracked],
  );

  const tabs: [View, string, number | null][] = [
    ["activity", "Activity", null],
    ["new", "Discover", reviewPool.filter(inCountry).length],
    ["watchlist", "Watchlist", watchlist.filter(inCountry).length],
  ];

  return (
    <main className="relative flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-950">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_15%_0%,rgba(147,197,253,0.18),transparent),radial-gradient(50%_100%_at_85%_0%,rgba(253,186,116,0.14),transparent)]" />
      <div className={`relative min-h-0 flex-1 [scrollbar-gutter:stable] ${locked ? "overflow-hidden" : "overflow-y-auto"}`}>
        <div className="mx-auto w-full max-w-[1120px] px-10 pb-16">
          <header className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-4">
            <div>
              <h1 className="flex items-center gap-1.5 text-[26px] font-medium tracking-tight text-gray-950 dark:text-neutral-50">
                Researchers
                <button
                  type="button"
                  onClick={() => setHelp(true)}
                  aria-label="How to read this page"
                  title="How to read this page"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                >
                  <CircleHelp className="h-[18px] w-[18px]" />
                </button>
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">Top AI researchers with a nexus to our markets</p>
            </div>
            <CountrySelect value={country} onChange={setCountry} counts={countsOf(view === "new" ? reviewPool : pool)} />
          </header>

          <nav className="mb-4 flex gap-6 border-b border-gray-200 dark:border-neutral-800" aria-label="Researcher views">
            {tabs.map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                aria-current={view === id ? "page" : undefined}
                onClick={() => setView(id)}
                className={`-mb-px inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-2.5 text-sm font-medium ${
                  view === id ? "border-gray-950 text-gray-950 dark:border-neutral-50 dark:text-neutral-50" : "border-transparent text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                }`}
              >
                {label}
                {n !== null && (
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                      id === "new" && n > 0 ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200" : "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400"
                    }`}
                  >
                    {n.toLocaleString("en-US")}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {view === "activity" && <ActivityView people={watchlist} events={events} country={country} onOpen={setOpenId} />}
          {view === "new" && <EvertraceView candidates={candidates} countries={countries} country={country} onOpen={setOpenId} existing={existing} />}
          {view === "watchlist" && <DatabaseView all={watchlist} country={country} openId={openId} onOpen={setOpenId} onLockScroll={lock} />}
        </div>
      </div>

      {open && (
        <ResearcherDrawer
          r={open}
          onClose={() => setOpenId(null)}
          extra={
            candidate && (
              <div className="mb-5 rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3 dark:border-violet-500/20 dark:bg-violet-500/10">
                <p className="text-xs font-medium text-violet-700 dark:text-violet-300">{candidate.source === "manual" ? `Note from ${candidate.added_by === "You" || !candidate.added_by ? "you" : candidate.added_by}` : "Why Evertrace surfaced them"}</p>
                <p className="mt-0.5 text-sm text-gray-800 dark:text-neutral-100">{candidate.reason}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <TrackButton id={candidate.author_id} size="lg" />
                  {candidate.source === "manual" && (
                    <button
                      type="button"
                      onClick={() => {
                        untrack(candidate.author_id);
                        removeCandidate(candidate.author_id);
                        setOpenId(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-neutral-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            )
          }
        />
      )}
      {help && <HelpSheet onClose={() => setHelp(false)} />}
    </main>
  );
}
