import { ChevronLeft, ChevronRight, Inbox, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getPerson as getFsPerson } from "../../associate/db/store";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { setInvestorTracked } from "../../tracking/store";
import { Avatar } from "../../tracking/ui/common";
import { timeAgo } from "../../tracking/time";
import { INVESTORS } from "../../tracking/data";
import { sendToInbox, trackAsTalent } from "../actions";
import { targetAsPerson } from "../data";
import {
  importance,
  isPersonTracked,
  isSecondLook,
  isTargetTracked,
  payingAttention,
  peopleIndex,
  personKey,
  personMoves,
  personRollups,
  topTargets,
  type Ctx,
} from "../selectors";
import { setRoles, setWatch, untrack, useHub } from "../store";
import { SNAPSHOT_FIELDS, type Role, type TrackedPerson, type Watch } from "../types";
import { useHubUI, type DrawerRequest } from "./context";
import { ImportanceDot, InFsChip, RoleChips, Rich, SentChip, SourceChip, Switch } from "./shared";
import { ghostButton, primaryButton, secondaryButton } from "./styles";

type Section = "timeline" | "diff" | "network" | "watch";

function resolve(ctx: Ctx, req: DrawerRequest): TrackedPerson | undefined {
  const people = peopleIndex(ctx);
  if ("personId" in req) return people.get(req.personId);
  if ("fsPersonId" in req) {
    const tracked = [...people.values()].find((p) => p.fsPersonId === req.fsPersonId && p.roles.length);
    if (tracked) return tracked;
    const fs = getFsPerson(req.fsPersonId);
    if (!fs) return undefined;
    return { ...targetAsPerson({ kind: "person", name: fs.name, headline: fs.headline, key: `fs:${fs.id}`, fsPersonId: fs.id, inFirstSignal: true, isFounder: false }), location: `${fs.city}, ${fs.country}` };
  }
  const match = [...people.values()].find((p) => p.roles.length && personKey(p) === req.target.key);
  return match ?? targetAsPerson(req.target);
}

export function PersonDrawer({ ctx, request, onClose }: { ctx: Ctx; request: DrawerRequest | null; onClose: () => void }) {
  const hub = useHub();
  const { toast, openDrawer } = useHubUI();
  const person = useMemo(() => (request ? resolve(ctx, request) : undefined), [ctx, request]);
  const initialSection: Section = request && "section" in request && request.section ? request.section : "timeline";
  const [section, setSection] = useState<Section>(initialSection);
  const moves = person ? personMoves(ctx, person.id) : [];
  const initialIndex = request && "eventId" in request && request.eventId ? Math.max(0, moves.findIndex((m) => m.id === request.eventId)) : 0;
  const [diffIndex, setDiffIndex] = useState(initialIndex);

  useEffect(() => {
    setSection(initialSection);
    setDiffIndex(initialIndex);
  }, [request]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, onClose]);

  if (!request || !person) return null;
  const tracked = isPersonTracked(ctx, person);
  const isNetwork = person.roles.includes("network");
  const sent = hub.sent.includes(person.id);
  const rollups = isNetwork ? personRollups(ctx, person.id) : [];
  const attention = payingAttention(ctx, person);
  const recentAttention = attention.filter((a) => Date.now() - new Date(a.at).getTime() < 7 * 86_400_000);

  const timeline = [
    ...moves.map((e) => ({ at: e.occurredAt, key: e.id, node: <MoveLine key={e.id} ctx={ctx} event={e} onDiff={() => { setSection("diff"); setDiffIndex(moves.indexOf(e)); }} /> })),
    ...rollups.map((r) => ({
      at: r.at,
      key: r.key,
      node: (
        <li key={r.key} className="flex items-start gap-2.5 py-2.5">
          <span className="mt-1.5"><ImportanceDot importance={r.importance} /></span>
          <div className="min-w-0 flex-1 text-sm text-gray-700 dark:text-neutral-300">
            {r.channel === "follow" ? "Followed" : "Engaged with"} {new Set(r.events.map((e) => e.detail.target.key)).size} {r.channel === "follow" ? "people on X" : "people on LinkedIn"}
            <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-neutral-400">{[...new Set(r.events.map((e) => e.detail.target.name))].slice(0, 4).join(", ")}</p>
          </div>
          <span className="text-xs text-gray-400">{timeAgo(r.at)}</span>
        </li>
      ),
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const sections: { id: Section; label: string }[] = [
    { id: "timeline", label: "Timeline" },
    ...(moves.length ? [{ id: "diff" as const, label: "What changed" }] : []),
    ...(isNetwork ? [{ id: "network" as const, label: "Engaging with" }] : []),
    ...(!isNetwork ? [{ id: "network" as const, label: "Who's paying attention" }] : []),
    { id: "watch", label: "Watch settings" },
  ];

  const move = moves[diffIndex];

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[560px] flex-col bg-white shadow-2xl dark:bg-neutral-950" role="dialog" aria-label={person.name}>
        <header className="border-b border-gray-100 p-5 dark:border-neutral-800">
          <div className="flex items-start gap-3">
            <Avatar name={person.name} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">{person.name}</p>
              <p className="text-sm text-gray-600 dark:text-neutral-300">{person.headline}</p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">{person.location}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-neutral-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {person.roles.length > 0 ? <RoleChips roles={person.roles} /> : <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-neutral-800">Not tracked</span>}
            {tracked && <SourceChip person={person} />}
            <InFsChip inFirstSignal={person.inFirstSignal} />
            {person.owner && <span className="text-xs text-gray-500 dark:text-neutral-400">Owner · {person.owner}</span>}
            {person.linkedinUrl && (
              <span title="Demo profile link — opens LinkedIn once live data is connected" className="text-gray-400">
                <LinkedinIcon className="h-3.5 w-3.5" />
              </span>
            )}
            {person.xHandle && (
              <span title="Demo handle — opens X once live data is connected" className="inline-flex items-center gap-0.5 text-xs text-gray-400">
                <TwitterIcon className="h-3 w-3" />@{person.xHandle}
              </span>
            )}
          </div>
          {person.passed && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              Passed by {person.passed.by} on {new Date(person.passed.on).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · original signal: {person.passed.signalType}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {sent ? <SentChip /> : (
              <button type="button" onClick={() => toast(sendToInbox(person))} className={primaryButton}>
                <Inbox className="h-3.5 w-3.5" /> Send to Inbox
              </button>
            )}
            {tracked ? (
              <button
                type="button"
                onClick={() => {
                  if (person.investorId) {
                    const inv = INVESTORS.find((v) => v.id === person.investorId)!;
                    setInvestorTracked(inv, false);
                  } else untrack([person.id]);
                  toast(`Stopped tracking ${person.name}.`);
                }}
                className={secondaryButton}
              >
                Untrack
              </button>
            ) : (
              <button type="button" onClick={() => toast(trackAsTalent(person))} className={secondaryButton}>
                <Plus className="h-3.5 w-3.5" /> Track as Talent
              </button>
            )}
          </div>
        </header>

        <nav className="flex gap-5 overflow-x-auto border-b border-gray-100 px-5 dark:border-neutral-800">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`-mb-px cursor-pointer border-b-2 py-2.5 text-sm whitespace-nowrap ${section === s.id ? "border-gray-950 font-medium text-gray-950 dark:border-neutral-100 dark:text-neutral-50" : "border-transparent text-gray-500 hover:text-gray-900 dark:text-neutral-400"}`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {section === "timeline" &&
            (timeline.length ? (
              <ul className="divide-y divide-gray-100 dark:divide-neutral-800">{timeline.map((t) => t.node)}</ul>
            ) : (
              <p className="text-sm text-gray-500 dark:text-neutral-400">{tracked ? "Nothing yet. Watching since " + new Date(person.addedOn).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + "." : "Not tracked yet, so there's no history. Track them to start watching."}</p>
            ))}

          {section === "diff" && move && (
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-700 dark:text-neutral-300">
                  <Rich text={move.summary} /> <span className="text-gray-400">· {timeAgo(move.occurredAt)} ago</span>
                </p>
                <div className="flex shrink-0 items-center gap-1 text-xs text-gray-500">
                  <button type="button" aria-label="Newer change" disabled={diffIndex === 0} onClick={() => setDiffIndex((i) => i - 1)} className="cursor-pointer rounded-md p-1 hover:bg-gray-100 disabled:cursor-default disabled:opacity-30 dark:hover:bg-neutral-800">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  Change {diffIndex + 1} of {moves.length}
                  <button type="button" aria-label="Older change" disabled={diffIndex === moves.length - 1} onClick={() => setDiffIndex((i) => i + 1)} className="cursor-pointer rounded-md p-1 hover:bg-gray-100 disabled:cursor-default disabled:opacity-30 dark:hover:bg-neutral-800">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-800">
                <div className="grid grid-cols-[110px_1fr_1fr] bg-gray-50 text-xs font-medium text-gray-500 dark:bg-neutral-900 dark:text-neutral-400">
                  <span className="px-3 py-2">Field</span>
                  <span className="px-3 py-2">Current</span>
                  <span className="px-3 py-2">Previous</span>
                </div>
                {SNAPSHOT_FIELDS.map(({ key, label }) => {
                  const now = move.detail.after[key];
                  const was = move.detail.before[key];
                  const changed = now !== was;
                  return (
                    <div key={key} className={`grid grid-cols-[110px_1fr_1fr] border-t border-gray-100 text-sm dark:border-neutral-800 ${changed ? "bg-yellow-100/80 dark:bg-amber-500/15" : ""}`}>
                      <span className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-neutral-400">{label}</span>
                      <span className={`px-3 py-2 ${changed ? "font-medium text-gray-950 dark:text-neutral-50" : "text-gray-700 dark:text-neutral-300"}`}>{now || <em className="text-gray-400">empty</em>}</span>
                      <span className="px-3 py-2 text-gray-500 dark:text-neutral-400">{was || <em className="text-gray-400">empty</em>}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-gray-400">Changed fields are highlighted.</p>
            </div>
          )}

          {section === "network" && isNetwork && (
            <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
              {topTargets(ctx, person.id, 30, 10).map(({ target, count }) => {
                const isTracked = isTargetTracked(ctx, target);
                return (
                  <li key={target.key} className="flex items-center gap-3 py-2.5">
                    <button type="button" onClick={() => openDrawer({ target })} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                      <Avatar name={target.name} size={32} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{target.name}</span>
                        <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{target.headline}</span>
                      </span>
                    </button>
                    <span className="text-xs text-gray-500">{count}×</span>
                    <InFsChip inFirstSignal={target.inFirstSignal} tracked={isTracked} />
                    {!isTracked && (
                      <button type="button" onClick={() => toast(trackAsTalent(target))} className={ghostButton}>
                        <Plus className="h-3.5 w-3.5" /> Track
                      </button>
                    )}
                  </li>
                );
              })}
              {topTargets(ctx, person.id).length === 0 && <p className="text-sm text-gray-500">No engagement or follows in the last 30 days.</p>}
            </ul>
          )}

          {section === "network" && !isNetwork && (
            <div>
              {recentAttention.length >= 2 && (
                <p className="mb-3 flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-800 dark:bg-violet-500/10 dark:text-violet-200">
                  <Sparkles className="h-3.5 w-3.5" /> Converging: {recentAttention.length} people you track paid attention this week.
                </p>
              )}
              <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
                {attention.map((a) => (
                  <li key={a.actor.id} className="flex items-center gap-3 py-2.5">
                    <button type="button" onClick={() => openDrawer({ personId: a.actor.id })} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                      <Avatar name={a.actor.name} size={32} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{a.actor.name}</span>
                        <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{a.actor.headline}</span>
                      </span>
                    </button>
                    <span className="text-xs text-gray-500">{a.channel === "X" ? "Followed on X" : "Engaged on LinkedIn"} · {timeAgo(a.at)}</span>
                  </li>
                ))}
                {attention.length === 0 && <p className="text-sm text-gray-500 dark:text-neutral-400">No one you track has followed or engaged with them in the last 30 days.</p>}
              </ul>
            </div>
          )}

          {section === "watch" && (
            <WatchSettings person={person} tracked={tracked} />
          )}
        </div>
      </aside>
    </>
  );
}

function MoveLine({ ctx, event, onDiff }: { ctx: Ctx; event: ReturnType<typeof personMoves>[number]; onDiff: () => void }) {
  const imp = importance(ctx, event);
  const second = isSecondLook(ctx, event);
  return (
    <li className="flex items-start gap-2.5 py-2.5">
      <span className="mt-1.5"><ImportanceDot importance={imp} /></span>
      <div className="min-w-0 flex-1 text-sm text-gray-700 dark:text-neutral-300">
        {second && <span className="mr-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">Second look</span>}
        <Rich text={event.summary} />
        <button type="button" onClick={onDiff} className="ml-2 cursor-pointer text-xs font-medium text-gray-500 underline-offset-2 hover:underline">
          What changed
        </button>
      </div>
      <span className="text-xs text-gray-400">{timeAgo(event.occurredAt)}</span>
    </li>
  );
}

function WatchSettings({ person, tracked }: { person: TrackedPerson; tracked: boolean }) {
  const { toast } = useHubUI();
  if (!tracked) {
    return <p className="text-sm text-gray-500 dark:text-neutral-400">Track this person to choose what to watch.</p>;
  }
  const toggleWatch = (k: keyof Watch) => setWatch(person.id, { ...person.watch, [k]: !person.watch[k] });
  const toggleRole = (r: Role) => {
    const next = person.roles.includes(r) ? person.roles.filter((x) => x !== r) : [...person.roles, r];
    if (next.length === 0) return toast("Keep at least one role, or untrack them instead.");
    setRoles(person.id, next);
  };
  const rows: { key: keyof Watch; label: string; hint: string }[] = [
    { key: "moves", label: "Moves", hint: "LinkedIn and X profile changes: new jobs, titles, stealth" },
    { key: "engagement", label: "Engagement", hint: "LinkedIn likes, reactions and comments" },
    { key: "follows", label: "Follows", hint: "Who they follow on X" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-gray-400 uppercase">What to watch</p>
        <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-neutral-800 dark:border-neutral-800">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span>
                <span className="block text-sm text-gray-900 dark:text-neutral-100">{r.label}</span>
                <span className="block text-xs text-gray-500 dark:text-neutral-400">{r.hint}</span>
              </span>
              <Switch checked={person.watch[r.key]} onChange={() => toggleWatch(r.key)} label={r.label} />
            </li>
          ))}
        </ul>
      </div>
      {!person.investorId && (
        <div>
          <p className="text-xs font-medium tracking-wide text-gray-400 uppercase">Role</p>
          <div className="mt-2 flex gap-2">
            {(["talent", "network"] as Role[]).map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-neutral-700">
                <input type="checkbox" checked={person.roles.includes(r)} onChange={() => toggleRole(r)} className="accent-gray-900" />
                {r === "talent" ? "Talent" : "Network"}
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
