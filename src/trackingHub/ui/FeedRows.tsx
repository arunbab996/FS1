import { ChevronDown, ExternalLink, Plus } from "lucide-react";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { Avatar, CompanyTile } from "../../tracking/ui/common";
import { timeAgo } from "../../tracking/time";
import { trackAsTalent } from "../actions";
import type { FeedItem, Rollup } from "../selectors";
import type { CompanyTag } from "../types";
import { useHubUI } from "./context";
import { ImportanceDot, InFsChip, Rich, SourceChip } from "./shared";
import { ghostButton, secondaryButton } from "./styles";

const rowBase = "flex gap-3 rounded-xl px-2 py-3 transition-colors";
const focusRing = "bg-gray-50 ring-2 ring-gray-900/10 dark:bg-neutral-900 dark:ring-neutral-100/10";

function dayWord(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d >= today) return "today";
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d >= yesterday) return "yesterday";
  return `on ${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`;
}

export function MoveRow({ item, focused }: { item: Extract<FeedItem, { kind: "move" }>; focused: boolean }) {
  const { openDrawer } = useHubUI();
  const { person, event } = item;
  const high = item.importance === "high";
  return (
    <div className={`${rowBase} ${focused ? focusRing : "hover:bg-gray-50 dark:hover:bg-neutral-900"}`}>
      <button type="button" onClick={() => openDrawer({ personId: person.id })} className="shrink-0 cursor-pointer">
        <Avatar name={person.name} size={44} />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${high ? "text-gray-900 dark:text-neutral-100" : "text-gray-700 dark:text-neutral-300"}`}>
          {item.secondLook && <span className="mr-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">Second look</span>}
          <Rich text={event.summary} />
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
          <span className="truncate">{person.headline}</span>
          <span>·</span>
          <span>{person.location}</span>
          <SourceChip person={person} />
          {person.owner && <span className="text-gray-400">· {person.owner}</span>}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="flex items-center gap-2 text-xs text-gray-400 dark:text-neutral-500">
          <ImportanceDot importance={item.importance} />
          {timeAgo(event.occurredAt)}
        </span>
        <button type="button" onClick={() => openDrawer({ personId: person.id, section: "diff", eventId: event.id })} className={ghostButton}>
          What changed
        </button>
      </div>
    </div>
  );
}

/** One row per Network person per day; expands to every person they engaged with or followed. */
export function RollupRow({ rollup, focused, expanded, onToggle }: { rollup: Rollup; focused: boolean; expanded: boolean; onToggle: () => void }) {
  const { openDrawer, toast } = useHubUI();
  const targets = [...new Map(rollup.events.map((e) => [e.detail.target.key, e])).values()];
  const n = targets.length;
  const verb = rollup.channel === "follow" ? "followed" : "engaged with";
  const b = rollup.breakdown;
  const chips = [
    b.founders && `${b.founders} ${b.founders === 1 ? "founder" : "founders"}`,
    b.notInFirstSignal && `${b.notInFirstSignal} not in FirstSignal`,
    b.alreadySignal && `${b.alreadySignal} already ${b.alreadySignal === 1 ? "a signal" : "signals"}`,
    b.tracked && `${b.tracked} you track`,
  ].filter(Boolean) as string[];

  return (
    <div className={`rounded-xl px-2 py-3 transition-colors ${focused ? focusRing : "hover:bg-gray-50 dark:hover:bg-neutral-900"}`}>
      <div className="flex gap-3">
        <button type="button" onClick={() => openDrawer({ personId: rollup.actor.id })} className="shrink-0 cursor-pointer">
          <Avatar name={rollup.actor.name} size={44} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug text-gray-700 dark:text-neutral-300">
            <button type="button" onClick={() => openDrawer({ personId: rollup.actor.id })} className="cursor-pointer font-medium text-gray-950 hover:underline dark:text-neutral-50">
              {rollup.actor.name}
            </button>{" "}
            {verb} {n === 1 ? <strong className="font-medium text-gray-950 dark:text-neutral-50">{targets[0].detail.target.name}</strong> : `${n} people`} {dayWord(rollup.at)}
            {rollup.channel === "follow" && <span className="text-gray-400"> on X</span>}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <div className="mr-1 flex -space-x-1.5">
              {targets.slice(0, 5).map((e) => (
                <span key={e.detail.target.key} className="rounded-full ring-2 ring-white dark:ring-neutral-950">
                  {e.detail.target.kind === "company" ? <CompanyTile name={e.detail.target.name} size={20} /> : <Avatar name={e.detail.target.name} size={20} />}
                </span>
              ))}
            </div>
            {chips.map((c) => (
              <span key={c} className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${c.includes("not in") ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300"}`}>
                {c}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="flex items-center gap-2 text-xs text-gray-400 dark:text-neutral-500">
            <ImportanceDot importance={rollup.importance} />
            {timeAgo(rollup.at)}
          </span>
          <button type="button" onClick={onToggle} aria-expanded={expanded} className={ghostButton}>
            {expanded ? "Hide" : `See ${n === 1 ? "it" : `all ${n}`}`}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      {expanded && (
        <ul className="mt-3 ml-[56px] divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {targets.map((e) => {
            const t = e.detail.target;
            const tracked = rollup.trackedTargets.includes(t.key);
            return (
              <li key={t.key} className="flex items-center gap-3 px-3 py-2.5">
                <button type="button" onClick={() => openDrawer({ target: t })} className="shrink-0 cursor-pointer">
                  {t.kind === "company" ? <CompanyTile name={t.name} size={32} /> : <Avatar name={t.name} size={32} />}
                </button>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => openDrawer({ target: t })} className="cursor-pointer text-sm font-medium text-gray-950 hover:underline dark:text-neutral-50">
                    {t.name}
                  </button>
                  <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{t.headline}</p>
                </div>
                <span className="hidden text-xs text-gray-500 sm:inline dark:text-neutral-400">
                  {e.type === "follow" ? (
                    <span className="inline-flex items-center gap-1">
                      <TwitterIcon className="h-2.5 w-2.5" /> Followed
                    </span>
                  ) : (
                    <span title="Demo post link — opens LinkedIn once live data is connected" className="inline-flex items-center gap-1">
                      {e.detail.kind === "comment" ? "Commented" : e.detail.kind === "reaction" ? "Reacted" : e.detail.kind === "share" ? "Shared" : "Liked"}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  )}
                </span>
                <InFsChip inFirstSignal={t.inFirstSignal} tracked={tracked} />
                {!tracked && (
                  <button type="button" onClick={() => toast(trackAsTalent(t))} className={secondaryButton}>
                    <Plus className="h-3.5 w-3.5" /> Track
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MinorRow({ item, focused, expanded, onToggle }: { item: Extract<FeedItem, { kind: "minor" }>; focused: boolean; expanded: boolean; onToggle: () => void }) {
  const { openDrawer } = useHubUI();
  const n = item.entries.length;
  return (
    <div className={`rounded-xl px-2 py-2 transition-colors ${focused ? focusRing : ""}`}>
      <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full cursor-pointer items-center gap-3 text-left">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center">
          <ImportanceDot importance="low" />
        </span>
        <span className="flex-1 text-sm text-gray-500 dark:text-neutral-400">
          {n} minor {n === 1 ? "update" : "updates"} · profile edits and activity around people you already know
        </span>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <ul className="mt-1 ml-[56px] space-y-1">
          {item.entries.map((e) => (
            <li key={e.key}>
              <button type="button" onClick={() => openDrawer({ personId: e.personId })} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-50 dark:text-neutral-300 dark:hover:bg-neutral-900">
                <span className="min-w-0 truncate">
                  <Rich text={e.summary} />
                </span>
                <span className="shrink-0 text-xs text-gray-400">{timeAgo(e.at)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const TAG_STYLE: Record<CompanyTag, string> = {
  tracked: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300",
  passed: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  portfolio: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  oss: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
};

export function TagChip({ tag }: { tag: CompanyTag }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${TAG_STYLE[tag]}`}>{tag === "oss" ? "OSS" : tag[0].toUpperCase() + tag.slice(1)}</span>;
}

export function CompanyRow({ item, focused }: { item: Extract<FeedItem, { kind: "company" }>; focused: boolean }) {
  const { deltaPct, metric, windowMonths } = item.event.detail;
  const up = deltaPct >= 0;
  return (
    <div className={`${rowBase} items-center ${focused ? focusRing : "hover:bg-gray-50 dark:hover:bg-neutral-900"}`}>
      <CompanyTile name={item.company.name} size={44} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-700 dark:text-neutral-300">
          <strong className="font-medium text-gray-950 dark:text-neutral-50">{item.company.name}</strong> · {metric}{" "}
          <span className={`font-medium ${up ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
            {up ? "+" : ""}
            {deltaPct}%
          </span>{" "}
          in {windowMonths} months
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
          <TagChip tag={item.company.tag} /> {item.company.oneLiner} · {item.company.location}
        </p>
      </div>
      <span className="shrink-0 text-xs text-gray-400 dark:text-neutral-500">{timeAgo(item.event.occurredAt)}</span>
    </div>
  );
}
