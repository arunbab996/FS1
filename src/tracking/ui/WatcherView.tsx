import { ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { bucketOf } from "../../trackingHub/selectors";
import { InFsChip } from "../../trackingHub/ui/shared";
import { watcherEvents, type Engagement } from "../scout";
import { timeAgo } from "../time";
import { Avatar, CompanyTile } from "./common";

type Kind = Engagement["detail"]["kind"];
const DAY = 86_400_000;
const ALL = watcherEvents();
const PEOPLE = [...new Map(ALL.map((e) => [e.actor.id, e.actor])).values()].sort((a, b) => a.name.localeCompare(b.name));

const VERB: Record<Kind, string> = { like: "liked", reaction: "reacted to", comment: "commented on", share: "shared" };
const KIND_LABEL: Record<Kind, string> = { like: "Liked", reaction: "Reacted to", comment: "Commented on", share: "Shared" };
const FILTER_LABEL: Record<Kind | "all", string> = { all: "All", like: "Likes", reaction: "Reactions", comment: "Comments", share: "Shares" };

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayWord(iso: string): string {
  const b = bucketOf(iso);
  return b === "Today" ? "today" : b === "Yesterday" ? "yesterday" : `on ${new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`;
}

/** One interaction: on its own, or inside a person's day. */
function Interaction({ event, actor, nested, onOpenProfile }: { event: Engagement; actor: (typeof ALL)[number]["actor"]; nested?: boolean; onOpenProfile: (personId: string) => void }) {
  const t = event.detail.target;
  return (
    <li className={`flex items-center gap-3 ${nested ? "px-3 py-2.5" : "rounded-xl px-2 py-3 hover:bg-gray-50 dark:hover:bg-neutral-900"}`}>
      {!nested && <Avatar name={actor.name} size={44} />}
      {nested && (t.kind === "company" ? <CompanyTile name={t.name} size={32} /> : <Avatar name={t.name} size={32} />)}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-gray-700 dark:text-neutral-300">
          {nested ? (
            <>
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
        <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-neutral-400">
          {t.headline}
          {event.detail.kind === "comment" ? ` · “${event.detail.postSnippet}”` : ""}
        </p>
      </div>
      <span title="Demo post link — opens LinkedIn once live data is connected" className="hidden items-center gap-1 text-xs text-gray-400 sm:inline-flex">
        View post <ExternalLink className="h-3 w-3" />
      </span>
      <InFsChip inFirstSignal={t.inFirstSignal} />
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
  const [open, setOpen] = useState<Set<string>>(new Set());

  const shown = ALL.filter(
    ({ event, actor }) =>
      Date.now() - new Date(event.occurredAt).getTime() < 30 * DAY &&
      (kind === "all" || event.detail.kind === kind) &&
      (!person || actor.id === person) &&
      (!notInFs || !event.detail.target.inFirstSignal),
  );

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
  const notInFsCount = new Set(shown.filter((r) => !r.event.detail.target.inFirstSignal).map((r) => r.event.detail.target.key)).size;

  return (
    <div className="mx-auto max-w-[860px] px-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <p className="text-sm text-gray-500 dark:text-neutral-400">
          Watching <span className="font-medium text-gray-900 dark:text-neutral-100">{PEOPLE.length} people</span> on LinkedIn · {shown.length} interactions in the last 30 days ·{" "}
          <span className="font-medium text-amber-700 dark:text-amber-300">{notInFsCount} people not in FirstSignal</span>
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {(["all", "like", "reaction", "comment", "share"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setKind(id)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${kind === id ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}
          >
            {FILTER_LABEL[id]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setNotInFs((v) => !v)}
          aria-pressed={notInFs}
          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${notInFs ? "bg-amber-500 text-white" : "border border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300"}`}
        >
          Not in FirstSignal
        </button>
        <select value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Filter by person" className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
          <option value="">Everyone we watch</option>
          {PEOPLE.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {buckets.map(([bucket, list]) => (
        <section key={bucket} className="mt-8">
          <h2 className="text-sm font-medium text-gray-950 dark:text-neutral-50">{bucket}</h2>
          <ul className="mt-2">
            {list.flatMap(([key, rows]) => {
              if (rows.length < 3) return rows.map((r) => <Interaction key={r.event.id} event={r.event} actor={r.actor} onOpenProfile={onOpenProfile} />);
              const actor = rows[0].actor;
              const expanded = open.has(key);
              const outside = rows.filter((r) => !r.event.detail.target.inFirstSignal).length;
              const comments = rows.filter((r) => r.event.detail.kind === "comment").length;
              return [
                <li key={key} className="rounded-xl px-2 py-3 hover:bg-gray-50 dark:hover:bg-neutral-900">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpen((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; })}
                    className="flex w-full cursor-pointer items-center gap-3 text-left"
                  >
                    <Avatar name={actor.name} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-gray-700 dark:text-neutral-300">
                        <span className="font-medium text-gray-950 dark:text-neutral-50">{actor.name}</span> interacted with {rows.length} posts {dayWord(rows[0].event.occurredAt)}
                        <span className="text-gray-400 dark:text-neutral-500"> · {timeAgo(rows[0].event.occurredAt)}</span>
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {comments > 0 && <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">{comments} {comments === 1 ? "comment" : "comments"}</span>}
                        {outside > 0 && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{outside} not in FirstSignal</span>}
                        <span className="truncate text-xs text-gray-500 dark:text-neutral-400">{actor.headline}</span>
                      </span>
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </button>
                  {expanded && (
                    <ul className="mt-3 ml-[56px] divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
                      {rows.map((r) => <Interaction key={r.event.id} event={r.event} actor={r.actor} nested onOpenProfile={onOpenProfile} />)}
                    </ul>
                  )}
                </li>,
              ];
            })}
          </ul>
        </section>
      ))}
      {shown.length === 0 && <p className="mt-10 text-center text-sm text-gray-500 dark:text-neutral-400">No interactions match these filters.</p>}
      <p className="mt-10 text-xs text-gray-400 dark:text-neutral-500">Demo data, invented for the prototype.</p>
    </div>
  );
}
