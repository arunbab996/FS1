import { Activity, Check, ChevronDown, ExternalLink, Heart, MessageSquare, Plus, Repeat2, Search, Sparkles, ThumbsUp, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_RANGE, inRange, rangePhrase, type DateRange } from "../dateRange";
import { DateFilter } from "./DateFilter";
import { BadgedAvatar, CountChips, DayCard, EmptyFeed, Highlights, StickyFilters, highlightCard } from "./feedBits";
import { bucketOf } from "../../trackingHub/selectors";
import { watcherEvents, type Engagement } from "../scout";
import { timeAgo } from "../time";
import { ME } from "../../trackingHub/data";
import { watchedSets } from "../scout";
import { useToast } from "../useToast";
import { addWatched, useWatchlist } from "../watchStore";
import { Avatar, CompanyTile } from "./common";
import { WatchToolbar } from "./WatchToolbar";

type Kind = Engagement["detail"]["kind"];
const DAY = 86_400_000;
const ALL = watcherEvents();
const PEOPLE = [...new Map(ALL.map((e) => [e.actor.id, e.actor])).values()].sort((a, b) => a.name.localeCompare(b.name));

const VERB: Record<Kind, string> = { like: "liked", reaction: "reacted to", comment: "commented on", share: "shared" };
const KIND_LABEL: Record<Kind, string> = { like: "Liked", reaction: "Reacted to", comment: "Commented on", share: "Shared" };
/** Icon and colour for each kind of interaction. */
const KIND_LOOK: Record<Kind, { icon: LucideIcon; tone: string; text: string }> = {
  like: { icon: ThumbsUp, tone: "bg-sky-500 text-white", text: "text-sky-500" },
  reaction: { icon: Heart, tone: "bg-rose-500 text-white", text: "text-rose-500" },
  comment: { icon: MessageSquare, tone: "bg-emerald-500 text-white", text: "text-emerald-500" },
  share: { icon: Repeat2, tone: "bg-violet-500 text-white", text: "text-violet-500" },
};
const PLURAL: Record<Kind, [string, string]> = { like: ["like", "likes"], reaction: ["reaction", "reactions"], comment: ["comment", "comments"], share: ["share", "shares"] };
const FILTER_LABEL: Record<Kind | "all", string> = { all: "All", like: "Likes", reaction: "Reactions", comment: "Comments", share: "Shares" };

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayWord(iso: string): string {
  const b = bucketOf(iso);
  return b === "Today" ? "today" : b === "Yesterday" ? "yesterday" : `on ${new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`;
}

/** How many times each watched person interacted in the last 30 days, for the picker. */
const COUNTS = new Map<string, number>();
for (const { event, actor } of ALL) {
  if (Date.now() - new Date(event.occurredAt).getTime() < 30 * DAY) COUNTS.set(actor.id, (COUNTS.get(actor.id) ?? 0) + 1);
}

/** "Everyone we watch", or one person: a searchable picker instead of a plain dropdown. */
function PersonPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = PEOPLE.find((p) => p.id === value);
  const q = query.trim().toLowerCase();
  const matches = PEOPLE.filter((p) => !q || p.name.toLowerCase().includes(q) || p.headline.toLowerCase().includes(q));

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function choose(id: string) {
    onChange(id);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className="relative" ref={ref}>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
            selected ? "border-gray-900 bg-gray-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          }`}
        >
          {selected && <Avatar name={selected.name} size={16} />}
          {selected ? selected.name : "Everyone we watch"}
          {!selected && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
        </button>
        {selected && (
          <button type="button" onClick={() => onChange("")} aria-label="Show everyone" className="ml-1 cursor-pointer rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-neutral-800">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute top-full left-0 z-30 mt-1.5 w-80 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-800">
          <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-2.5 py-1.5 focus-within:border-gray-400 dark:border-neutral-600">
            <Search className="h-3.5 w-3.5 text-gray-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) choose(matches[0].id);
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Search people we watch"
              className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100"
            />
          </label>
          <ul role="listbox" className="mt-1 max-h-72 overflow-y-auto">
            {!q && (
              <li>
                <button type="button" onClick={() => choose("")} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-700">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-[11px] font-semibold text-gray-500 dark:bg-neutral-700">All</span>
                  <span className="flex-1">Everyone we watch</span>
                  {!value && <Check className="h-4 w-4" />}
                </button>
              </li>
            )}
            {matches.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => choose(p.id)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-gray-50 dark:hover:bg-neutral-700">
                  <Avatar name={p.name} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-gray-900 dark:text-neutral-100">{p.name}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{p.headline}</span>
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">{COUNTS.get(p.id) ?? 0}</span>
                  {value === p.id && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            ))}
            {matches.length === 0 && <li className="px-2 py-3 text-sm text-gray-500">No one we watch matches “{query}”.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

/** One interaction: on its own, or inside a person's day. */
function Interaction({ event, actor, nested, onOpenProfile, watching, onWatch }: { event: Engagement; actor: (typeof ALL)[number]["actor"]; nested?: boolean; onOpenProfile: (personId: string) => void; watching: boolean; onWatch: () => void }) {
  const t = event.detail.target;
  const look = KIND_LOOK[event.detail.kind];
  return (
    <li className={`flex items-center gap-4 ${nested ? "px-4 py-3" : "px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-neutral-900"}`}>
      {!nested && <BadgedAvatar name={actor.name} icon={look.icon} tone={look.tone} label={KIND_LABEL[event.detail.kind]} />}
      {nested && (t.kind === "company" ? <CompanyTile name={t.name} size={32} /> : <Avatar name={t.name} size={32} />)}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-gray-700 dark:text-neutral-300">
          {nested ? (
            <>
              <look.icon className={`mr-1 inline h-3.5 w-3.5 align-[-2px] ${look.text}`} />
              <span className="font-medium text-gray-950 dark:text-neutral-50">{KIND_LABEL[event.detail.kind]}</span> a post by{" "}
            </>
          ) : (
            <>
              <span className="font-medium text-gray-950 dark:text-neutral-50">{actor.name}</span> {VERB[event.detail.kind]} a post by{" "}
            </>
          )}
          {t.fsPersonId ? (
            <button type="button" onClick={() => onOpenProfile(t.fsPersonId!)} className="cursor-pointer font-medium text-gray-950 hover:underline dark:text-neutral-50">
              {t.name}
            </button>
          ) : (
            <span className="font-medium text-gray-950 dark:text-neutral-50">{t.name}</span>
          )}
          {!nested && <span className="text-gray-400 dark:text-neutral-500"> · {timeAgo(event.occurredAt)}</span>}
        </p>
        <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-neutral-400">{t.headline}</p>
        {event.detail.kind === "comment" && (
          <p className="mt-1.5 line-clamp-2 border-l-2 border-emerald-300 pl-2.5 text-xs text-gray-600 italic dark:border-emerald-500/50 dark:text-neutral-300">“{event.detail.postSnippet}”</p>
        )}
      </div>
      <span title="Demo post link — opens LinkedIn once live data is connected" className="hidden items-center gap-1 text-xs text-gray-400 sm:inline-flex">
        View post <ExternalLink className="h-3 w-3" />
      </span>
      {t.kind === "person" ? (
        watching ? (
          <span className="inline-flex w-[76px] items-center justify-end gap-1 text-[11px] text-gray-400">
            <Check className="h-3 w-3" /> In Scout
          </span>
        ) : (
          <button
            type="button"
            onClick={onWatch}
            title={`Add ${t.name} to Scout to see their profile changes`}
            className="inline-flex w-[76px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            <Plus className="h-3 w-3" /> Scout
          </button>
        )
      ) : (
        <span className="w-[76px]" />
      )}
    </li>
  );
}

/**
 * Watcher: who the people we monitor interact with on LinkedIn (likes, reactions, comments and
 * shares). The value is who they engage with, so busy days fold into one row per person.
 */
export function WatcherView({ onOpenProfile }: { onOpenProfile: (personId: string) => void }) {
  const [kind, setKind] = useState<Kind | "all">("all");
  const [person, setPerson] = useState("");
  const [notInFs, setNotInFs] = useState(false);
  const [range, setRange] = useState<DateRange>(DEFAULT_RANGE);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [toast, showToast] = useToast();
  const watchlist = useWatchlist();
  const sets = watchedSets(watchlist);
  const interactionProps = (t: Engagement["detail"]["target"]) => ({
    onOpenProfile,
    watching: sets.scout.has(t.name.toLowerCase()) || sets.scout.has(`w-t-${t.key}`),
    onWatch: () => {
      addWatched([{ id: `w-t-${t.key}`, name: t.name, headline: t.headline, scout: true, watcher: false, list: "From Watcher", owner: ME, country: "", addedAt: new Date().toISOString() }]);
      showToast(`Added ${t.name} to Scout.`);
    },
  });

  const base = ALL.filter(
    ({ event, actor }) =>
      inRange(event.occurredAt, range) &&
      !watchlist.removed.watcher.includes(actor.id) &&
      (!person || actor.id === person) &&
      (!notInFs || !event.detail.target.inFirstSignal),
  );
  const shown = base.filter(({ event }) => kind === "all" || event.detail.kind === kind);
  // People (not companies) the watched group engages with most: more distinct watchers first.
  const byTarget = new Map<string, { target: Engagement["detail"]["target"]; actors: (typeof ALL)[number]["actor"][]; count: number }>();
  for (const { event, actor } of shown) {
    const t = event.detail.target;
    if (t.kind !== "person") continue;
    const entry = byTarget.get(t.key) ?? { target: t, actors: [], count: 0 };
    entry.count += 1;
    if (!entry.actors.some((a) => a.id === actor.id)) entry.actors.push(actor);
    byTarget.set(t.key, entry);
  }
  const attention = [...byTarget.values()].filter((e) => e.count >= 2).sort((a, b) => b.actors.length - a.actors.length || b.count - a.count).slice(0, 3);
  const chips = (["all", "like", "reaction", "comment", "share"] as const).map((id) => ({
    id,
    label: FILTER_LABEL[id],
    count: id === "all" ? base.length : base.filter((r) => r.event.detail.kind === id).length,
  }));
  const clear = () => {
    setKind("all");
    setPerson("");
    setNotInFs(false);
    setRange(DEFAULT_RANGE);
  };

  // One group per monitored person per day.
  const groups = new Map<string, typeof shown>();
  for (const row of shown) {
    const k = `${row.actor.id}|${dayKey(row.event.occurredAt)}`;
    groups.set(k, [...(groups.get(k) ?? []), row]);
  }
  const ordered = [...groups.entries()].sort((a, b) => b[1][0].event.occurredAt.localeCompare(a[1][0].event.occurredAt));
  const buckets: [string, typeof ordered][] = [];
  for (const g of ordered) {
    const b = bucketOf(g[1][0].event.occurredAt);
    const last = buckets[buckets.length - 1];
    if (last && last[0] === b) last[1].push(g);
    else buckets.push([b, [g]]);
  }

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <WatchToolbar mode="watcher" summary={<>on LinkedIn · {shown.length} interactions {rangePhrase(range)}</>} lists={["Crosshair"]} toast={toast} onToast={showToast} />
      {attention.length > 0 && (
        <Highlights id="watcher" count={attention.length} icon={Sparkles} title="Getting attention" hint="who the people you watch engage with most">
          {attention.map(({ target: t, actors, count }) => {
            const props = interactionProps(t);
            return (
              <div key={t.key} className={highlightCard}>
                <div className="flex items-center gap-3">
                  <Avatar name={t.name} size={40} />
                  <div className="min-w-0">
                    {t.fsPersonId ? (
                      <button type="button" onClick={() => onOpenProfile(t.fsPersonId!)} className="block max-w-full cursor-pointer truncate text-left text-sm font-medium text-gray-950 hover:underline dark:text-neutral-50">
                        {t.name}
                      </button>
                    ) : (
                      <p className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{t.name}</p>
                    )}
                    <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{t.headline}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="flex">
                    {actors.slice(0, 4).map((a) => (
                      <span key={a.id} title={a.name} className="-ml-1.5 rounded-full ring-2 ring-white first:ml-0 dark:ring-neutral-950">
                        <Avatar name={a.name} size={22} />
                      </span>
                    ))}
                  </span>
                  <p className="text-xs text-gray-600 dark:text-neutral-300">
                    {actors.length === 1 ? actors[0].name.split(" ")[0] : `${actors.length} people you watch`} · {count} {count === 1 ? "interaction" : "interactions"}
                  </p>
                </div>
                <div className="mt-auto flex items-center gap-2 pt-3">
                  {props.watching ? (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-neutral-400">
                      <Check className="h-3 w-3" /> In Scout
                    </span>
                  ) : (
                    <button type="button" onClick={props.onWatch} className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gray-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-900">
                      <Plus className="h-3 w-3" /> Scout
                    </button>
                  )}
                  {!t.inFirstSignal && <span className="ml-auto text-[11px] font-medium text-amber-600 dark:text-amber-400">Not in FirstSignal</span>}
                </div>
              </div>
            );
          })}
        </Highlights>
      )}

      <StickyFilters>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CountChips options={chips} value={kind} onChange={setKind} />
          <DateFilter value={range} onChange={setRange} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PersonPicker value={person} onChange={setPerson} />
          <button
            type="button"
            onClick={() => setNotInFs((v) => !v)}
            aria-pressed={notInFs}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${notInFs ? "bg-amber-500 text-white" : "border border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300"}`}
          >
            Not in FirstSignal
          </button>
        </div>
      </StickyFilters>

      {buckets.map(([bucket, list]) => (
        <DayCard key={bucket} title={bucket} count={list.reduce((n, [, rows]) => n + rows.length, 0)}>
          {list.flatMap(([key, rows]) => {
            if (rows.length < 3) return rows.map((r) => <Interaction key={r.event.id} event={r.event} actor={r.actor} {...interactionProps(r.event.detail.target)} />);
            const actor = rows[0].actor;
            const expanded = open.has(key);
            const byKind = (Object.keys(KIND_LOOK) as Kind[]).map((k) => [k, rows.filter((r) => r.event.detail.kind === k).length] as const).filter(([, n]) => n > 0);
            const targets = [...new Map(rows.map((r) => [r.event.detail.target.name, r.event.detail.target])).values()];
            return [
              <li key={key} className={expanded ? "bg-gray-50/60 dark:bg-neutral-900/50" : ""}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; })}
                  className="flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left hover:bg-gray-50 dark:hover:bg-neutral-900"
                >
                  <BadgedAvatar name={actor.name} icon={Activity} tone="bg-gray-900 text-white dark:bg-neutral-100 dark:text-neutral-900" label="Busy day" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-gray-700 dark:text-neutral-300">
                      <span className="font-medium text-gray-950 dark:text-neutral-50">{actor.name}</span> interacted with {rows.length} posts {dayWord(rows[0].event.occurredAt)}
                      <span className="text-gray-400 dark:text-neutral-500"> · {timeAgo(rows[0].event.occurredAt)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-neutral-400">{actor.headline}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {byKind.map(([k, n]) => {
                        const L = KIND_LOOK[k];
                        return (
                          <span key={k} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
                            <L.icon className={`h-3 w-3 ${L.text}`} /> {n} {PLURAL[k][n === 1 ? 0 : 1]}
                          </span>
                        );
                      })}
                    </span>
                  </span>
                  <span className="hidden items-center sm:flex" title={targets.map((t) => t.name).join(", ")}>
                    {targets.slice(0, 4).map((t) => (
                      <span key={t.name} className="-ml-2 rounded-full ring-2 ring-white first:ml-0 dark:ring-neutral-950">
                        <Avatar name={t.name} size={26} />
                      </span>
                    ))}
                    {targets.length > 4 && <span className="ml-1.5 text-[11px] text-gray-500 dark:text-neutral-400">+{targets.length - 4}</span>}
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
                </button>
                {expanded && (
                  <ul className="mx-4 mb-4 ml-[76px] divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-950">
                    {rows.map((r) => <Interaction key={r.event.id} event={r.event} actor={r.actor} nested {...interactionProps(r.event.detail.target)} />)}
                  </ul>
                )}
              </li>,
            ];
          })}
        </DayCard>
      ))}
      {shown.length === 0 && <EmptyFeed text="No interactions match these filters." onClear={clear} />}
      <p className="mt-10 text-xs text-gray-400 dark:text-neutral-500">Demo data, invented for the prototype.</p>
    </div>
  );
}
