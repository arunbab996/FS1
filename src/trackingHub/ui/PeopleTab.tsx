import { Check, ChevronRight, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { FIRMS, INVESTORS } from "../../tracking/data";
import { isTracked, setFirmTracked, setInvestorTracked } from "../../tracking/store";
import { Avatar, FirmLogo } from "../../tracking/ui/common";
import { timeAgo } from "../../tracking/time";
import { ME, OWNERS } from "../data";
import { activityVolume, latestMove, sourceLabel, topTargets, trackedPeople, type Ctx, type OwnerFilter } from "../selectors";
import { addToList, setOwner, setRoles, untrack } from "../store";
import type { TrackedPerson } from "../types";
import { useHubUI } from "./context";
import { ImportanceDot, OverflowMenu, Rich, RoleChips, Segmented, SourceChip, Switch, WatchChips } from "./shared";
import { SourcesPanel } from "./SourcesPanel";
import { primaryButton, secondaryButton } from "./styles";

type View = "talent" | "network" | "all";
const WEEK = 7 * 86_400_000;
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
/** "**Priya Raman** started a company" → "Started a company", since the row already names them. */
const withoutName = (summary: string, name: string) => {
  const rest = summary.replace(`**${name}** `, "");
  return rest === summary ? summary : rest.charAt(0).toUpperCase() + rest.slice(1);
};

const selectClass = "rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200";

export function PeopleTab({ ctx, owner }: { ctx: Ctx; owner: OwnerFilter }) {
  const [view, setView] = useState<View>("talent");
  const [query, setQuery] = useState("");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const q = query.trim().toLowerCase();
  const people = trackedPeople(ctx).filter((p) => (owner === "everyone" || p.owner === ME) && (!q || p.name.toLowerCase().includes(q) || p.headline.toLowerCase().includes(q)));

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "talent", label: "Talent" },
            { value: "network", label: "Network" },
            { value: "all", label: "All" },
          ]}
        />
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm focus-within:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900">
            <Search className="h-3.5 w-3.5 text-gray-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="w-52 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100" />
          </label>
          <button type="button" onClick={() => setSourcesOpen(true)} className={secondaryButton}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> Sources
          </button>
        </div>
      </div>

      {view === "talent" && <TalentTable ctx={ctx} people={people.filter((p) => p.roles.includes("talent"))} />}
      {view === "network" && <NetworkView ctx={ctx} query={q} people={people.filter((p) => p.roles.includes("network") && !p.investorId)} />}
      {view === "all" && <AllTable ctx={ctx} people={people} />}

      {sourcesOpen && <SourcesPanel ctx={ctx} onClose={() => setSourcesOpen(false)} />}
    </div>
  );
}

function TalentTable({ ctx, people }: { ctx: Ctx; people: TrackedPerson[] }) {
  const { openDrawer, toast } = useHubUI();
  const [source, setSource] = useState("");
  const [ownerF, setOwnerF] = useState("");
  const [country, setCountry] = useState("");
  const [recent, setRecent] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newList, setNewList] = useState("");

  const sources = [...new Set(people.map(sourceLabel))].sort();
  const countries = [...new Set(people.map((p) => p.country).filter(Boolean))].sort();
  const rows = useMemo(
    () =>
      people
        .map((p) => ({ p, latest: latestMove(ctx, p.id) }))
        .filter(({ p, latest }) => (!source || sourceLabel(p) === source) && (!ownerF || p.owner === ownerF) && (!country || p.country === country) && (!recent || (latest && Date.now() - new Date(latest.event.occurredAt).getTime() < WEEK)))
        .sort((a, b) => (b.latest?.event.occurredAt ?? b.p.addedOn).localeCompare(a.latest?.event.occurredAt ?? a.p.addedOn)),
    [ctx, people, source, ownerF, country, recent],
  );
  const lists = [...new Set(["APAC AI researchers", "Ex-Grab PMs", ...ctx.hub.addedSources.filter((s) => s.type === "scout_list").map((s) => s.label)])];
  const ids = [...selected];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source" className={selectClass}>
          <option value="">All sources</option>
          {sources.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={ownerF} onChange={(e) => setOwnerF(e.target.value)} aria-label="Owner" className={selectClass}>
          <option value="">All owners</option>
          {OWNERS.map((o) => <option key={o}>{o}</option>)}
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" className={selectClass}>
          <option value="">All countries</option>
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-neutral-300">
          <input type="checkbox" checked={recent} onChange={() => setRecent((v) => !v)} className="accent-gray-900" />
          Changed in last 7 days
        </label>
        <span className="ml-auto text-xs text-gray-400">{rows.length} people</span>
      </div>

      {selected.size > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 text-sm dark:bg-neutral-900">
          <span className="font-medium text-gray-900 dark:text-neutral-100">{selected.size} selected</span>
          <select
            value=""
            onChange={(e) => {
              setOwner(ids, e.target.value);
              toast(`Owner set to ${e.target.value} for ${ids.length} ${ids.length === 1 ? "person" : "people"}.`);
            }}
            aria-label="Change owner"
            className={selectClass}
          >
            <option value="" disabled>Change owner…</option>
            {OWNERS.map((o) => <option key={o}>{o}</option>)}
          </select>
          <select
            value=""
            onChange={(e) => {
              addToList(ids, e.target.value);
              toast(`Added ${ids.length} to “${e.target.value}”.`);
              setSelected(new Set());
            }}
            aria-label="Add to list"
            className={selectClass}
          >
            <option value="" disabled>Add to list…</option>
            {lists.map((l) => <option key={l}>{l}</option>)}
          </select>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newList.trim()) return;
              addToList(ids, newList.trim());
              toast(`Added ${ids.length} to new list “${newList.trim()}”.`);
              setNewList("");
              setSelected(new Set());
            }}
            className="flex items-center gap-1"
          >
            <input value={newList} onChange={(e) => setNewList(e.target.value)} placeholder="or a new list" className={`${selectClass} w-32`} />
          </form>
          <button
            type="button"
            onClick={() => {
              untrack(ids);
              toast(`Stopped tracking ${ids.length} ${ids.length === 1 ? "person" : "people"}.`);
              setSelected(new Set());
            }}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
          >
            Untrack
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto cursor-pointer text-xs text-gray-500 hover:text-gray-900">
            Clear
          </button>
        </div>
      )}

      <div className="mt-3 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full min-w-[980px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs text-gray-400 dark:border-neutral-800 dark:text-neutral-500">
              <th className="w-10 py-2.5 pl-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={rows.length > 0 && selected.size === rows.length}
                  onChange={() => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.p.id)))}
                  className="accent-gray-900"
                />
              </th>
              <th className="w-[23%] py-2.5 pr-3 font-medium">Person</th>
              <th className="w-[11%] py-2.5 pr-3 font-medium">Location</th>
              <th className="py-2.5 pr-3 font-medium">Latest change</th>
              <th className="w-[110px] py-2.5 pr-3 font-medium">Watching</th>
              <th className="w-[130px] py-2.5 pr-3 font-medium">Source</th>
              <th className="w-[96px] py-2.5 pr-3 font-medium">Owner</th>
              <th className="w-[80px] py-2.5 pr-3 font-medium">Added</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, latest }) => (
              <tr key={p.id} onClick={() => openDrawer({ personId: p.id })} className="cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50/80 dark:border-neutral-800 dark:hover:bg-neutral-800/40">
                <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={selected.has(p.id)}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (next.has(p.id)) next.delete(p.id);
                        else next.add(p.id);
                        return next;
                      })
                    }
                    className="accent-gray-900"
                  />
                </td>
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.name} size={32} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900 dark:text-neutral-100">{p.name}</p>
                      <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{p.headline}</p>
                    </div>
                  </div>
                </td>
                <td className="truncate py-3 pr-3 text-xs text-gray-600 dark:text-neutral-300">{p.location.split(",")[0]}</td>
                <td className="py-3 pr-3">
                  {latest ? (
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5"><ImportanceDot importance={latest.importance} /></span>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-xs text-gray-700 dark:text-neutral-300"><Rich text={withoutName(latest.event.summary, p.name)} /></p>
                        <p className="text-[11px] text-gray-400">{timeAgo(latest.event.occurredAt)} ago</p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">{isToday(p.addedOn) ? "Watching since today" : "No changes yet"}</span>
                  )}
                </td>
                <td className="py-3 pr-3"><WatchChips watch={p.watch} /></td>
                <td className="py-3 pr-3"><SourceChip person={p} /></td>
                <td className="truncate py-3 pr-3 text-xs text-gray-600 dark:text-neutral-300">{p.owner}</td>
                <td className="py-3 pr-3 text-xs text-gray-500 dark:text-neutral-400">{shortDate(p.addedOn)}</td>
                <td className="py-3 pr-2" onClick={(e) => e.stopPropagation()}>
                  <OverflowMenu
                    items={[
                      { label: "Edit watch", onClick: () => openDrawer({ personId: p.id, section: "watch" }) },
                      p.roles.includes("network")
                        ? { label: "Remove Network role", onClick: () => setRoles(p.id, ["talent"]) }
                        : { label: "Also track as Network", onClick: () => setRoles(p.id, ["talent", "network"]) },
                      { label: "Untrack", danger: true, onClick: () => { untrack([p.id]); toast(`Stopped tracking ${p.name}.`); } },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-12 text-center text-sm text-gray-500 dark:text-neutral-400">No talent matches these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Network: investors grouped by firm (as in Investor Tracking), then operators and angels. */
function NetworkView({ ctx, query, people }: { ctx: Ctx; query: string; people: TrackedPerson[] }) {
  const { openDrawer, toast } = useHubUI();
  const [open, setOpen] = useState<Set<string>>(() => new Set(ctx.prefs.firms.slice(0, 1)));
  const firms = FIRMS.map((firm) => {
    const all = INVESTORS.filter((v) => v.firmId === firm.id);
    const shown = all.filter((v) => !query || v.name.toLowerCase().includes(query) || firm.name.toLowerCase().includes(query));
    return { firm, all, shown, trackedCount: all.filter((v) => isTracked(ctx.prefs, v)).length };
  }).filter((f) => f.shown.length);

  return (
    <div className="mt-4 space-y-8">
      <section>
        <h3 className="text-sm font-medium text-gray-950 dark:text-neutral-50">Operators and angels <span className="font-normal text-gray-400">· {people.length}</span></h3>
        <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {people.map((p) => {
            const top = topTargets(ctx, p.id, 30, 3);
            return (
              <li key={p.id} onClick={() => openDrawer({ personId: p.id })} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-gray-50/80 dark:hover:bg-neutral-800/40">
                <Avatar name={p.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-950 dark:text-neutral-50">
                    {p.name} <span className="text-xs text-gray-400 capitalize">· {p.networkKind}</span>
                  </p>
                  <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{p.headline}</p>
                </div>
                <div className="hidden w-[38%] min-w-0 text-xs text-gray-500 lg:block dark:text-neutral-400">
                  <span className="font-medium text-gray-900 dark:text-neutral-100">{activityVolume(ctx, p.id)}</span> in 30 days
                  {top.length > 0 && <span className="block truncate">Most: {top.map((t) => `${t.target.name} (${t.count})`).join(", ")}</span>}
                </div>
                <SourceChip person={p} />
                <span onClick={(e) => e.stopPropagation()}>
                  <OverflowMenu items={[{ label: "Edit watch", onClick: () => openDrawer({ personId: p.id, section: "watch" }) }, { label: "Untrack", danger: true, onClick: () => { untrack([p.id]); toast(`Stopped tracking ${p.name}.`); } }]} />
                </span>
              </li>
            );
          })}
          {people.length === 0 && <li className="px-4 py-8 text-center text-sm text-gray-500">No operators or angels match.</li>}
        </ul>
      </section>

      <section>
        <h3 className="text-sm font-medium text-gray-950 dark:text-neutral-50">Investors, by firm</h3>
        <div className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {firms.map(({ firm, all, shown, trackedCount }) => {
            const whole = ctx.prefs.firms.includes(firm.id);
            const expanded = open.has(firm.id) || Boolean(query);
            return (
              <div key={firm.id}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpen((prev) => { const next = new Set(prev); if (next.has(firm.id)) next.delete(firm.id); else next.add(firm.id); return next; })}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    <ChevronRight className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${expanded ? "rotate-90" : ""}`} />
                    <FirmLogo firm={firm} size={32} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{firm.name}</span>
                      <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{firm.hq} · {all.length} investors</span>
                    </span>
                  </button>
                  <span className={`hidden rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline ${whole ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : trackedCount ? "bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200" : "text-gray-400"}`}>
                    {whole ? "Whole firm" : trackedCount ? `${trackedCount} of ${all.length} tracked` : "Not tracked"}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-neutral-400">
                    Track firm
                    <Switch checked={whole} onChange={() => setFirmTracked(firm.id, !whole)} label={`Track all of ${firm.name}`} />
                  </span>
                </div>
                {expanded && (
                  <ul className="border-t border-gray-100 bg-gray-50/60 py-1 dark:border-neutral-800 dark:bg-neutral-950/40">
                    {shown.map((v) => {
                      const tracked = isTracked(ctx.prefs, v);
                      const id = `inv-${v.id}`;
                      const top = topTargets(ctx, id, 30, 3);
                      return (
                        <li key={v.id} className="flex items-center gap-3 py-2 pr-4 pl-[60px]">
                          <button type="button" onClick={() => openDrawer({ personId: id })} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                            <Avatar name={v.name} size={32} />
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-gray-950 dark:text-neutral-50">{v.name} <span className="text-gray-400">· {v.title}</span></span>
                              <span className="flex items-center gap-1 truncate text-xs text-gray-500 dark:text-neutral-400">
                                <TwitterIcon className="h-2.5 w-2.5" />@{v.handle} · {activityVolume(ctx, id)} follows in 30 days
                                {top.length > 0 && ` · most followed: ${top.map((t) => t.target.name).join(", ")}`}
                              </span>
                            </span>
                          </button>
                          <button type="button" onClick={() => setInvestorTracked(v, !tracked)} className={tracked ? primaryButton : secondaryButton}>
                            {tracked ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {tracked ? "Tracking" : "Track"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function AllTable({ ctx, people }: { ctx: Ctx; people: TrackedPerson[] }) {
  const { openDrawer } = useHubUI();
  return (
    <ul className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
      {people.map((p) => {
        const latest = latestMove(ctx, p.id);
        return (
          <li key={p.id} onClick={() => openDrawer({ personId: p.id })} className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-gray-50/80 dark:hover:bg-neutral-800/40">
            <Avatar name={p.name} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-gray-950 dark:text-neutral-50">{p.name}</p>
              <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{latest ? <Rich text={latest.event.summary} /> : p.headline}</p>
            </div>
            <RoleChips roles={p.roles} />
            <WatchChips watch={p.watch} />
            <SourceChip person={p} />
          </li>
        );
      })}
    </ul>
  );
}
