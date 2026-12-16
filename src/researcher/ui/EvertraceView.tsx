import { ArrowDownUp, Check, PencilLine, Plus, Search, Sparkles, Undo2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addCandidate } from "../added";
import type { Candidate } from "../evertrace";
import { track, untrack, useTracked } from "../tracked";
import { countryFlag, countryLabel, TIER_LABEL, type Country } from "../types";
import { compact, institutionOf, relDate } from "../view";
import { AddResearcherDialog, type Existing } from "./AddResearcherDialog";
import { InitialsAvatar, InstitutionLogo, ProfileLinks, TopicChip } from "./bits";

type Tab = "review" | "tracked";
type Sort = "newest" | "h" | "cites";

const pill = "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap";

/** Track / Tracked toggle, shared by the tile and the drawer. */
export function TrackButton({ id, size = "md" }: { id: string; size?: "md" | "lg" }) {
  const tracked = useTracked();
  const pad = size === "lg" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs";
  if (tracked[id])
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className={`inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 ${pad}`}>
          <Check className="h-3.5 w-3.5" /> Tracked
        </span>
        <button type="button" onClick={() => untrack(id)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100">
          <Undo2 className="h-3.5 w-3.5" /> Undo
        </button>
      </span>
    );
  return (
    <button type="button" onClick={() => track(id)} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-950 font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white ${pad}`}>
      <Plus className="h-3.5 w-3.5" /> Track
    </button>
  );
}

function Box({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-lg bg-gray-50 px-3 py-2 dark:bg-neutral-800/60 ${className}`}>
      <p className="mb-1.5 text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:text-neutral-400">{label}</p>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-gray-950 tabular-nums dark:text-neutral-50">{value}</p>
      <p className="text-[11px] text-gray-500 dark:text-neutral-400">{label}</p>
    </div>
  );
}

/** One researcher surfaced by Evertrace, laid out like an equity signal tile. */
function CandidateTile({ c, onOpen }: { c: Candidate; onOpen: () => void }) {
  const inst = institutionOf(c);
  const companies = [...c.startups.map((s) => ({ name: s, startup: true })), ...c.big_cos.map((s) => ({ name: s, startup: false }))];
  return (
    <div
      onClick={(e) => !(e.target as HTMLElement).closest("button, a") && onOpen()}
      data-candidate={c.author_id}
      className="rs-row-in cursor-pointer rounded-xl border border-gray-200 bg-white p-3 transition-[box-shadow,border-color] hover:border-gray-300 hover:shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-neutral-600"
    >
      {/* Row 1: who they are + source */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {c.source !== "manual" && <span className={`${pill} bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200`}>{TIER_LABEL[c.tier]}</span>}
          {c.seniority && <span className={`${pill} bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200`}>{c.seniority[0].toUpperCase() + c.seniority.slice(1)} career</span>}
          <span className={`${pill} bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200`}>
            {countryLabel(c.country)} <span className="ml-0.5">{countryFlag(c.country)}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-gray-500 dark:text-neutral-400">
          {c.source === "manual" ? (
            <span className={`${pill} inline-flex items-center gap-1 bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300`}>
              <PencilLine className="h-3 w-3" /> Added by {c.added_by === "You" || !c.added_by ? "you" : c.added_by}
            </span>
          ) : (
            <span className={`${pill} inline-flex items-center gap-1 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300`}>
              <Sparkles className="h-3 w-3" /> Evertrace
            </span>
          )}
          {relDate(c.surfaced_at)}
        </div>
      </div>

      {/* Row 2: why they surfaced */}
      <div className="mt-2 flex gap-2.5">
        <InitialsAvatar r={c} size={38} />
        <div className="min-w-0">
          <p className="text-sm leading-snug text-gray-700 dark:text-neutral-200">
            <span className="font-semibold text-gray-950 dark:text-neutral-50">{c.name}</span> · {c.reason}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
            <InstitutionLogo name={inst} size={16} />
            <span className="truncate">{[inst, c.lab && c.lab !== inst ? c.lab : null].filter(Boolean).join(" · ")}</span>
          </p>
        </div>
      </div>

      {/* Row 3: the numbers, topics and companies */}
      <div className="mt-2.5 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-1.5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.1fr)_minmax(0,0.8fr)]">
        <Box label="Research">
          <div className="grid grid-cols-4 gap-2">
            <Stat label="h-index" value={String(c.h_index ?? "–")} />
            <Stat label="Cites last yr" value={compact(c.citations_last_year)} />
            <Stat label="Total cites" value={compact(c.cited_by_count)} />
            <Stat label="Since" value={String(c.first_pub_year_seen ?? "–")} />
          </div>
        </Box>
        <Box label="Topics">
          <div className="flex flex-wrap gap-1">
            {c.top_topics.slice(0, 3).map((t) => (
              <TopicChip key={t} title={t}>
                {t}
              </TopicChip>
            ))}
          </div>
        </Box>
        <Box label="Companies on their papers" className="col-span-2 lg:col-span-1">
          {companies.length ? (
            <ul className="space-y-0.5">
              {companies.slice(0, 2).map((x) => (
                <li key={x.name} className="truncate text-[13px] text-gray-800 dark:text-neutral-100">
                  <span className={`mr-1.5 text-[11px] font-medium ${x.startup ? "text-amber-700 dark:text-amber-300" : "text-gray-500 dark:text-neutral-400"}`}>{x.startup ? "Startup" : "Industry"}</span>
                  {x.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-gray-400 dark:text-neutral-500">None listed</p>
          )}
        </Box>
      </div>

      {/* Row 4: links + track */}
      <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2.5 dark:border-neutral-800">
        <ProfileLinks r={c} />
        <span className="ml-auto">
          <TrackButton id={c.author_id} />
        </span>
      </div>
    </div>
  );
}

/** New researchers from Evertrace, as tiles, each with a Track button. */
export function EvertraceView({
  candidates,
  countries,
  country,
  onOpen,
  existing,
}: {
  candidates: Candidate[];
  countries: string[];
  country: Country | null;
  onOpen: (id: string) => void;
  existing: (id: string, name: string) => (Existing & { id: string }) | null;
}) {
  const tracked = useTracked();
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  const [tab, setTab] = useState<Tab>("review");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  const inCountry = useMemo(() => candidates.filter((c) => !country || c.country === country), [candidates, country]);
  // Someone tracked while you're here stays in "To review" (showing Tracked + Undo) until you leave.
  const [trackedBefore] = useState(tracked);
  const review = inCountry.filter((c) => !trackedBefore[c.author_id]);
  const done = inCountry.filter((c) => tracked[c.author_id]);
  const reviewCount = inCountry.filter((c) => !tracked[c.author_id]).length;
  const needle = q.trim().toLowerCase();
  const list = (tab === "review" ? review : done)
    .filter((c) => !needle || [c.name, c.reason, c.lab ?? "", ...c.local_institutions, ...c.top_topics, ...c.startups].join(" ").toLowerCase().includes(needle))
    .sort((a, b) =>
      sort === "h" ? (b.h_index ?? 0) - (a.h_index ?? 0) : sort === "cites" ? (b.citations_last_year ?? 0) - (a.citations_last_year ?? 0) : b.surfaced_at.localeCompare(a.surfaced_at),
    );

  const seg = (on: boolean) =>
    `cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ${on ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-950 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"}`;

  return (
    <>
      <div className="sticky top-0 z-20 -mx-2 flex items-center gap-2 bg-white/95 px-2 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/95">
        <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-neutral-800" role="group" aria-label="Review status">
          <button type="button" aria-pressed={tab === "review"} onClick={() => setTab("review")} className={seg(tab === "review")}>
            To review <span className="ml-1 text-xs font-normal text-gray-400 tabular-nums">{reviewCount}</span>
          </button>
          <button type="button" aria-pressed={tab === "tracked"} onClick={() => setTab("tracked")} className={seg(tab === "tracked")}>
            Tracked <span className="ml-1 text-xs font-normal text-gray-400 tabular-nums">{done.length}</span>
          </button>
        </div>
        <label className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, institution, topic or company"
            aria-label="Search new researchers"
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </label>
        <label className="relative inline-flex items-center">
          <ArrowDownUp className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
          <select
            value={sort}
            aria-label="Sort"
            onChange={(e) => setSort(e.target.value as Sort)}
            className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-4 pl-9 text-sm font-medium text-gray-700 outline-none hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <option value="newest">Newest</option>
            <option value="h">h-index</option>
            <option value="cites">Citations last year</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gray-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white"
        >
          <Plus className="h-4 w-4" /> Add researcher
        </button>
      </div>

      {list.length ? (
        <div className="flex flex-col gap-2">
          {list.map((c) => (
            <CandidateTile key={c.author_id} c={c} onOpen={() => onOpen(c.author_id)} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-gray-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm font-medium text-gray-800 dark:text-neutral-100">
            {needle ? "No researchers match your search" : tab === "review" ? "You’re all caught up" : "Nobody tracked yet"}
          </p>
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            {needle ? "Try a different search." : tab === "review" ? "New researchers from Evertrace will show up here." : "Hit Track on a researcher to add them to the watchlist."}
          </p>
          {!needle && tab === "review" && (
            <button type="button" onClick={() => setAdding(true)} className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900">
              <Plus className="h-4 w-4" /> Add someone you found
            </button>
          )}
        </div>
      )}

      {adding && (
        <AddResearcherDialog
          countries={countries}
          existing={existing}
          onClose={() => setAdding(false)}
          onOpenExisting={(id) => {
            setAdding(false);
            onOpen(id);
          }}
          onAdd={(c, andTrack) => {
            addCandidate(c);
            if (andTrack) track(c.author_id);
            setAdding(false);
            setTab("review");
            setQ("");
            setSort("newest");
            setToast({ id: c.author_id, text: andTrack ? `${c.name} added and tracked` : `${c.name} added to Discover` });
          }}
        />
      )}

      {toast && (
        <div role="status" className="rs-row-in fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-gray-950 py-2.5 pr-2 pl-4 text-sm text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-950">
          <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
          {toast.text}
          <button type="button" onClick={() => (onOpen(toast.id), setToast(null))} className="cursor-pointer rounded-lg px-2 py-1 font-medium underline-offset-2 hover:underline">
            View
          </button>
          <button type="button" aria-label="Dismiss" onClick={() => setToast(null)} className="cursor-pointer rounded-lg p-1 opacity-60 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
