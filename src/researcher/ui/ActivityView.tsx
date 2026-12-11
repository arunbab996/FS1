import { ArrowUpRight, BookOpen, Building2, Handshake, Plus, Search, Sparkles, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { ago, buildActivity, dayLabel, GROUP_OF, GROUPS, type ActivityEvent, type ActivityGroup, type ActivityKind } from "../activity";
import { useTracked } from "../tracked";
import { TIER_LABEL, type Country, type Researcher } from "../types";
import { institutionOf } from "../view";
import { InitialsAvatar } from "./bits";

const PAGE = 60;

const KIND_STYLE: Record<ActivityKind, { icon: typeof TrendingUp; cls: string }> = {
  h_index: { icon: TrendingUp, cls: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300" },
  citations: { icon: ArrowUpRight, cls: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300" },
  moved: { icon: Building2, cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  topic: { icon: Sparkles, cls: "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-300" },
  papers: { icon: BookOpen, cls: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300" },
  investor: { icon: Handshake, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
  tracked: { icon: Plus, cls: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" },
};

/** The event sentence with the changed value in bold. */
function Sentence({ e }: { e: ActivityEvent }) {
  if (!e.emphasis) return <>{e.text}</>;
  const i = e.text.lastIndexOf(e.emphasis);
  if (i < 0) return <>{e.text}</>;
  return (
    <>
      {e.text.slice(0, i)}
      <span className="font-medium text-gray-950 dark:text-neutral-50">{e.emphasis}</span>
      {e.text.slice(i + e.emphasis.length)}
    </>
  );
}

function EventRow({ e, r, onOpen }: { e: ActivityEvent; r: Researcher; onOpen: () => void }) {
  const { icon: Icon, cls } = KIND_STYLE[e.kind];
  const inst = institutionOf(r);
  return (
    <button
      type="button"
      onClick={onOpen}
      data-event={e.kind}
      className="group flex w-full cursor-pointer items-start gap-3 border-b border-gray-100 px-4 py-3 text-left last:border-b-0 hover:bg-gray-50/80 dark:border-neutral-800/80 dark:hover:bg-neutral-900"
    >
      <span className="relative shrink-0">
        <InitialsAvatar r={r} size={36} />
        <span className={`absolute -right-1 -bottom-1 flex h-[18px] w-[18px] items-center justify-center rounded-full ring-2 ring-white dark:ring-neutral-950 ${cls}`}>
          <Icon className="h-2.5 w-2.5" strokeWidth={2.5} />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug text-gray-700 dark:text-neutral-300">
          <span className="font-semibold text-gray-950 group-hover:underline dark:text-neutral-50">{r.name}</span> <Sentence e={e} />
        </span>
        <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-neutral-400">
          {[r.source === "evertrace" ? "From Evertrace" : `#${r.rank} ${TIER_LABEL[r.tier]}`, r.country, inst].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="shrink-0 pt-0.5 text-xs text-gray-400 tabular-nums dark:text-neutral-500">{ago(e.at)}</span>
    </button>
  );
}

/** What changed on researchers' profiles, newest first, grouped by day. */
export function ActivityView({ people, country, onOpen }: { people: Researcher[]; country: Country | null; onOpen: (id: string) => void }) {
  const tracked = useTracked();
  const [group, setGroup] = useState<ActivityGroup | null>(null);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const byId = useMemo(() => new Map(people.map((r) => [r.author_id, r])), [people]);
  const all = useMemo(() => buildActivity(people, tracked), [people, tracked]);
  const needle = q.trim().toLowerCase();
  const base = all.filter((e) => {
    const r = byId.get(e.authorId);
    if (!r || (country && r.country !== country)) return false;
    return !needle || [r.name, r.lab ?? "", ...r.local_institutions, e.text].join(" ").toLowerCase().includes(needle);
  });
  const counts = Object.fromEntries(GROUPS.map((g) => [g.id, base.filter((e) => GROUP_OF[e.kind] === g.id).length])) as Record<ActivityGroup, number>;
  const events = group ? base.filter((e) => GROUP_OF[e.kind] === group) : base;

  const days: [string, ActivityEvent[]][] = [];
  for (const e of events.slice(0, limit)) {
    const label = dayLabel(e.at);
    const last = days[days.length - 1];
    if (last && last[0] === label) last[1].push(e);
    else days.push([label, [e]]);
  }

  const chip = (on: boolean) =>
    `inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${
      on ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950" : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:text-neutral-200"
    }`;

  return (
    <>
      <div className="sticky top-0 z-20 -mx-2 bg-white/95 px-2 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/95">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Activity type">
            <button type="button" aria-pressed={!group} onClick={() => (setGroup(null), setLimit(PAGE))} className={chip(!group)}>
              All <span className="text-xs font-normal opacity-60 tabular-nums">{base.length}</span>
            </button>
            {GROUPS.map((g) => (
              <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => (setGroup(g.id), setLimit(PAGE))} className={chip(group === g.id)}>
                {g.label} <span className="text-xs font-normal opacity-60 tabular-nums">{counts[g.id]}</span>
              </button>
            ))}
          </div>
          <label className="relative ml-auto flex w-full max-w-[300px] items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => (setQ(e.target.value), setLimit(PAGE))}
              placeholder="Search people or activity"
              aria-label="Search activity"
              className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
        </div>
      </div>

      {days.length ? (
        <div className="space-y-5">
          {days.map(([label, list]) => (
            <section key={label}>
              <h3 className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-neutral-400">{label}</h3>
              <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-neutral-800">
                {list.map((e) => (
                  <EventRow key={e.id} e={e} r={byId.get(e.authorId)!} onOpen={() => onOpen(e.authorId)} />
                ))}
              </div>
            </section>
          ))}
          {events.length > limit && (
            <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full cursor-pointer rounded-xl border border-gray-200 py-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900">
              Show more · {limit} of {events.length}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-gray-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm font-medium text-gray-800 dark:text-neutral-100">{group === "tracked" && !needle ? "Nobody tracked in the last 30 days" : "No activity matches"}</p>
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            {group === "tracked" && !needle ? "Researchers you track from Evertrace show up here." : "Try another filter or search."}
          </p>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-gray-400 dark:text-neutral-500">Last 30 days. Profile and investor events are sample data for the demo.</p>
    </>
  );
}
