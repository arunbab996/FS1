import { CircleHelp } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { asTracked, CANDIDATES } from "../evertrace";
import { RESEARCHERS } from "../load";
import { useTracked } from "../tracked";
import type { Country } from "../types";
import "../researcher.css";
import { ActivityView } from "./ActivityView";
import { DatabaseView } from "./DatabaseView";
import { EvertraceView, TrackButton } from "./EvertraceView";
import { HelpSheet } from "./HelpSheet";
import { ResearcherDrawer } from "./ResearcherDrawer";

type View = "activity" | "new" | "database";

const seg = (on: boolean) =>
  `cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium ${
    on ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-950 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
  }`;

/** Researchers: an activity feed, new researchers from Evertrace, and the database table. */
export function ResearcherView() {
  const tracked = useTracked();
  const [view, setView] = useState<View>("activity");
  const [country, setCountry] = useState<Country | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [locked, setLocked] = useState(false);
  const lock = useCallback((v: boolean) => setLocked(v), []);

  // The database is the ranked list plus anyone tracked from Evertrace.
  const database = useMemo(() => [...CANDIDATES.filter((c) => tracked[c.author_id]).map((c) => asTracked(c, tracked[c.author_id])), ...RESEARCHERS], [tracked]);
  const byId = useMemo(() => new Map([...CANDIDATES, ...database].map((r) => [r.author_id, r])), [database]);
  const open = openId ? byId.get(openId) : undefined;
  const candidate = openId ? CANDIDATES.find((c) => c.author_id === openId) : undefined;

  const inCountry = (r: { country: Country }) => !country || r.country === country;
  const toReview = CANDIDATES.filter((c) => !tracked[c.author_id] && inCountry(c)).length;
  const inDatabase = database.filter(inCountry).length;

  const tabs: [View, string, number | null][] = [
    ["activity", "Activity", null],
    ["new", "New from Evertrace", toReview],
    ["database", "Database", inDatabase],
  ];

  return (
    <main className="relative flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-950">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_15%_0%,rgba(147,197,253,0.18),transparent),radial-gradient(50%_100%_at_85%_0%,rgba(253,186,116,0.14),transparent)]" />
      <div className={`relative min-h-0 flex-1 [scrollbar-gutter:stable] ${locked ? "overflow-hidden" : "overflow-y-auto"}`}>
        <div className="mx-auto w-full max-w-[1120px] px-10 pb-16">
          <header className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-4">
            <div>
              <h1 className="text-[26px] font-medium tracking-tight text-gray-950 dark:text-neutral-50">Researchers</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">Top AI researchers with a nexus to our markets</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-neutral-800" role="group" aria-label="Country">
                {(
                  [
                    [null, "All"],
                    ["SG", "Singapore"],
                    ["AU", "Australia"],
                  ] as [Country | null, string][]
                ).map(([c, label]) => (
                  <button key={label} type="button" aria-pressed={country === c} onClick={() => setCountry(c)} className={seg(country === c)}>
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setHelp(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-gray-300 hover:text-gray-950 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-neutral-50"
              >
                <CircleHelp className="h-4 w-4" /> How to read this
              </button>
            </div>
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

          {view === "activity" && <ActivityView people={database} country={country} onOpen={setOpenId} />}
          {view === "new" && <EvertraceView country={country} onOpen={setOpenId} />}
          {view === "database" && <DatabaseView all={database} country={country} openId={openId} onOpen={setOpenId} onLockScroll={lock} />}
        </div>
      </div>

      {open && (
        <ResearcherDrawer
          r={open}
          onClose={() => setOpenId(null)}
          extra={
            candidate && (
              <div className="mb-5 rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3 dark:border-violet-500/20 dark:bg-violet-500/10">
                <p className="text-xs font-medium text-violet-700 dark:text-violet-300">Why Evertrace surfaced them</p>
                <p className="mt-0.5 text-sm text-gray-800 dark:text-neutral-100">{candidate.reason}</p>
                <div className="mt-3">
                  <TrackButton id={candidate.author_id} size="lg" />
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
