import { ArrowRight, Briefcase, ChevronRight, FileText, Globe, Heading, Rocket, Search, Sparkles, TrendingUp, UserPen, X, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_RANGE, inRange, rangePhrase, type DateRange } from "../dateRange";
import { DateFilter } from "./DateFilter";
import { BadgedAvatar, CountChips, DayCard, EmptyFeed, Highlights, StickyFilters, highlightCard } from "./feedBits";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { bucketOf } from "../../trackingHub/selectors";
import { SNAPSHOT_FIELDS } from "../../trackingHub/types";
import { Rich } from "../../trackingHub/ui/shared";
import { CATEGORY_LABEL, FIELD_LABEL, allScoutChanges, type ScoutCategory, type ScoutChange } from "../scout";
import { timeAgo } from "../time";
import { useToast } from "../useToast";
import { useWatchlist } from "../watchStore";
import { Avatar } from "./common";
import { WatchToolbar } from "./WatchToolbar";

const CHANGES = allScoutChanges();
const listOf = (c: ScoutChange) => (c.person.source.type === "passed" ? "Passed signals" : c.person.source.label);
const LISTS = [...new Set(CHANGES.map(listOf))].sort();

/** Icon and colour for each kind of change, shown on the avatar. */
const LOOK: Record<ScoutCategory, { icon: LucideIcon; tone: string }> = {
  job: { icon: Briefcase, tone: "bg-emerald-500 text-white" },
  headline: { icon: Heading, tone: "bg-sky-500 text-white" },
  bio: { icon: FileText, tone: "bg-violet-500 text-white" },
  website: { icon: Globe, tone: "bg-amber-500 text-white" },
  profile: { icon: UserPen, tone: "bg-gray-500 text-white" },
};

/** Started a company or went stealth: the changes we most want to catch early. */
const isFounderSignal = (c: ScoutChange) => c.event.subtype === "started_company" || c.event.subtype === "stealth_or_exploring";

/** One line of before → after for the change that matters most (bios are too long to preview). */
function preview(c: ScoutChange): { before: string; after: string } | null {
  if (c.origin === "traction") return null;
  const { before: b, after: a } = c.event.detail;
  const role = (s: typeof b) => [s.title, s.company].filter(Boolean).join(" at ") || "No current role";
  if (c.category === "job") return { before: role(b), after: role(a) };
  if (c.category === "headline") return { before: b.headline || "No headline", after: a.headline || "No headline" };
  if (c.category === "website") return { before: b.website || "No website", after: a.website || "No website" };
  return null;
}

/** Scout: profile changes on LinkedIn and X for the people we watch, with a Current vs Previous log. */
export function ScoutView({ onOpenProfile }: { onOpenProfile: (personId: string) => void }) {
  const [category, setCategory] = useState<ScoutCategory | "all">("all");
  const [list, setList] = useState("");
  const [origin, setOrigin] = useState<"" | "scout" | "passed" | "tracked">("");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRange>(DEFAULT_RANGE);
  const [log, setLog] = useState<ScoutChange | null>(null);
  const [toast, showToast] = useToast();
  const watchlist = useWatchlist();
  const q = query.trim().toLowerCase();

  const base = CHANGES.filter(
    (c) =>
      !watchlist.removed.scout.includes(c.person.id) &&
      inRange(c.event.occurredAt, range) &&
      (!list || listOf(c) === list) &&
      (!origin || signalList(c) === origin || (origin === "scout" && c.origin === "scout")) &&
      (!q || c.person.name.toLowerCase().includes(q)),
  );
  const shown = base.filter((c) => category === "all" || c.category === category);
  const standouts = category === "all" || category === "job" ? base.filter(isFounderSignal).slice(0, 3) : [];
  const buckets: [string, ScoutChange[]][] = [];
  for (const c of shown) {
    const b = bucketOf(c.event.occurredAt);
    const last = buckets[buckets.length - 1];
    if (last && last[0] === b) last[1].push(c);
    else buckets.push([b, [c]]);
  }
  const chips = (["all", "job", "headline", "bio", "website", "profile"] as const).map((id) => ({
    id,
    label: id === "all" ? "All" : id === "job" ? "Job changes" : CATEGORY_LABEL[id],
    count: id === "all" ? base.length : base.filter((c) => c.category === id).length,
  }));
  const clear = () => {
    setCategory("all");
    setList("");
    setOrigin("");
    setQuery("");
    setRange(DEFAULT_RANGE);
  };

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <WatchToolbar mode="scout" summary={<>on LinkedIn and X · {shown.length} changes {rangePhrase(range)}</>} lists={LISTS} toast={toast} onToast={showToast} />
      {standouts.length > 0 && (
        <Highlights icon={Sparkles} title="Worth a look" hint="started a company or went stealth">
          {standouts.map((c) => (
            <div key={c.event.id} className={highlightCard}>
              <div className="flex items-center gap-3">
                <BadgedAvatar name={c.person.name} size={40} icon={Rocket} tone="bg-emerald-500 text-white" label="Founder signal" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{c.person.name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-neutral-400">
                    {c.person.location} · {timeAgo(c.event.occurredAt)} ago
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-gray-700 dark:text-neutral-300">
                <Rich text={c.summary} />
              </p>
              {c.origin === "traction" ? (
                <p className="mt-1">
                  <SignalTag change={c} />
                </p>
              ) : (
                <p className="mt-1 truncate text-xs text-gray-400 dark:text-neutral-500">Was {preview(c)?.before ?? "—"}</p>
              )}
              <div className="mt-auto flex items-center gap-2 pt-3">
                <button type="button" onClick={() => setLog(c)} className="cursor-pointer rounded-lg bg-gray-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-900">
                  View changes
                </button>
                {c.person.fsPersonId ? (
                  <button type="button" onClick={() => onOpenProfile(c.person.fsPersonId!)} className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                    Open profile
                  </button>
                ) : (
                  <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">Not in FirstSignal</span>
                )}
              </div>
            </div>
          ))}
        </Highlights>
      )}

      <StickyFilters>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CountChips options={chips} value={category} onChange={setCategory} />
          <DateFilter value={range} onChange={setRange} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm focus-within:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900">
            <Search className="h-3.5 w-3.5 text-gray-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="w-44 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100" />
          </label>
          <select value={list} onChange={(e) => setList(e.target.value)} aria-label="Filter by list" className="max-w-[240px] rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            <option value="">All lists</option>
            {LISTS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <select value={origin} onChange={(e) => setOrigin(e.target.value as typeof origin)} aria-label="Filter by source" className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
            <option value="">All sources</option>
            <option value="scout">Scout</option>
            <option value="passed">Passed signals</option>
            <option value="tracked">Tracked signals</option>
          </select>
        </div>
      </StickyFilters>

      {buckets.map(([bucket, rows]) => (
        <DayCard key={bucket} title={bucket} count={rows.length}>
          {rows.map((c) => {
            const look = LOOK[c.category];
            const diff = preview(c);
            return (
              <li key={c.event.id} className="group flex cursor-pointer items-center gap-4 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-neutral-900" onClick={() => setLog(c)}>
                <BadgedAvatar name={c.person.name} icon={look.icon} tone={look.tone} label={CATEGORY_LABEL[c.category]} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-gray-700 dark:text-neutral-300">
                    <Rich text={c.summary} /> <span className="text-gray-400 dark:text-neutral-500">· {timeAgo(c.event.occurredAt)}</span>
                  </p>
                  {diff && (
                    <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs">
                      <span className="max-w-[45%] truncate text-gray-400 line-through decoration-gray-300 dark:text-neutral-500">{diff.before}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-gray-400" />
                      <span className="truncate font-medium text-gray-800 dark:text-neutral-200">{diff.after}</span>
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {isFounderSignal(c) && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <Rocket className="h-2.5 w-2.5" /> Founder signal
                      </span>
                    )}
                    {c.origin === "traction" && <SignalTag change={c} />}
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
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenProfile(c.person.fsPersonId!);
                      }}
                      className="hidden cursor-pointer rounded-full border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-white sm:inline dark:border-neutral-700 dark:text-neutral-300"
                    >
                      In FirstSignal
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 group-hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                    View changes <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </li>
            );
          })}
        </DayCard>
      ))}
      {shown.length === 0 && <EmptyFeed text="No profile changes match these filters." onClear={clear} />}
      <p className="mt-10 text-xs text-gray-400 dark:text-neutral-500">Demo data, invented for the prototype.</p>

      {log && <ChangeLog change={log} onClose={() => setLog(null)} />}
    </div>
  );
}

/** Which signal list a change comes from: Passed signals, Tracked signals, or Scout's own lists (null). */
const signalList = (c: ScoutChange): "passed" | "tracked" | null => (c.origin !== "traction" ? null : c.person.passed ? "passed" : "tracked");

/** Marks a LinkedIn change on someone from Passed signals or Tracked signals. */
function SignalTag({ change }: { change: ScoutChange }) {
  const passed = signalList(change) === "passed";
  return (
    <span
      title={`LinkedIn change on someone in ${passed ? "Passed signals: people we passed on" : "Tracked signals: people the team follows"}`}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${passed ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"}`}
    >
      <TrendingUp className="h-2.5 w-2.5" /> {passed ? "Passed signals" : "Tracked signals"}
    </span>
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
        {change.origin === "traction" ? (
          <div className="space-y-3 p-5 text-sm">
            <div className="flex items-center gap-2">
              <SignalTag change={change} />
              <span className="text-gray-500 dark:text-neutral-400">{change.person.passed ? `Passed by ${change.person.passed.by}` : `Tracked by ${change.person.owner}`}</span>
            </div>
            <dl className="overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-800">
              {[
                ["What changed", change.note ?? "—"],
                ["Headline", change.person.headline],
                ["Location", change.person.location],
                ["Signal score", change.person.signalScore != null ? String(change.person.signalScore) : "—"],
              ].map(([k, val], i) => (
                <div key={k} className={`grid grid-cols-[110px_1fr] ${i ? "border-t border-gray-100 dark:border-neutral-800" : ""}`}>
                  <dt className="bg-gray-50 px-3 py-2 text-xs font-medium text-gray-500 dark:bg-neutral-900 dark:text-neutral-400">{k}</dt>
                  <dd className="px-3 py-2 text-gray-800 dark:text-neutral-200">{val}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-gray-400">For Passed and Tracked signals we note what changed, not the previous version of the profile.</p>
          </div>
        ) : (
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
        )}
      </div>
    </>
  );
}
