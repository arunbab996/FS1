import { useEffect, useMemo, useState } from "react";
import { allSources, bucketOf, feed, sourceLabel, worthALook, type Ctx, type FeedFilters, type OwnerFilter, type Range, type TypeFilter } from "../selectors";
import { useHubUI } from "./context";
import { CompanyRow, MinorRow, MoveRow, RollupRow } from "./FeedRows";
import { Switch } from "./shared";
import { WorthALook } from "./WorthALook";

const TYPES: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "moves", label: "Moves" },
  { id: "engagement", label: "Engagement" },
  { id: "follows", label: "Follows" },
  { id: "companies", label: "Companies" },
];

const EMPTY: Record<TypeFilter, string> = {
  all: "Nothing has happened around the people you track in this range.",
  moves: "No profile moves in this range. Moves show up when someone you track changes job, title or headline.",
  engagement: "No LinkedIn engagement from your Network in this range.",
  follows: "No X follows from your Network in this range.",
  companies: "No company metric changes in this range.",
};

export function ActivityTab({ ctx, range, owner, active }: { ctx: Ctx; range: Range; owner: OwnerFilter; active: boolean }) {
  const { openDrawer } = useHubUI();
  const [type, setType] = useState<TypeFilter>("all");
  const [notInFs, setNotInFs] = useState(false);
  const [source, setSource] = useState("");
  const [showMinor, setShowMinor] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState(-1);

  const filters: FeedFilters = { range, owner, type, notInFirstSignal: notInFs, source, showMinor };
  const items = useMemo(() => feed(ctx, filters), [ctx, range, owner, type, notInFs, source, showMinor]); // eslint-disable-line react-hooks/exhaustive-deps
  const cards = useMemo(() => worthALook(ctx, range, owner), [ctx, range, owner]);
  const sourceOptions = useMemo(() => [...new Set(["Passed signals", ...allSources(ctx).filter((s) => s.type !== "passed" && s.type !== "firm").map((s) => s.label), "Investor firms", ...[...ctx.hub.added].map(sourceLabel)])], [ctx]);

  const toggle = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // j / k move through the feed, Enter opens the focused row. Esc is handled by the drawer.
  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable || e.metaKey || e.ctrlKey) return;
      if (e.key === "j") setFocus((f) => Math.min(items.length - 1, f + 1));
      else if (e.key === "k") setFocus((f) => Math.max(0, f - 1));
      else if (e.key === "Enter" && focus >= 0 && items[focus]) {
        const item = items[focus];
        if (item.kind === "move") openDrawer({ personId: item.person.id, section: "diff", eventId: item.event.id });
        else if (item.kind === "rollup") toggle(item.key);
        else if (item.kind === "minor") toggle(item.key);
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, items, focus, openDrawer]);

  useEffect(() => {
    if (focus >= 0) document.querySelector(`[data-feed-index="${focus}"]`)?.scrollIntoView({ block: "nearest" });
  }, [focus]);

  const buckets: [string, { item: (typeof items)[number]; index: number }[]][] = [];
  items.forEach((item, index) => {
    const b = bucketOf(item.at);
    const last = buckets[buckets.length - 1];
    if (last && last[0] === b) last[1].push({ item, index });
    else buckets.push([b, [{ item, index }]]);
  });

  return (
    <div>
      <WorthALook cards={cards} />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setType(t.id);
                setFocus(-1);
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${
                type === t.id ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              {t.label}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-gray-200 dark:bg-neutral-700" />
          <button
            type="button"
            onClick={() => setNotInFs((v) => !v)}
            aria-pressed={notInFs}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${
              notInFs ? "bg-amber-500 text-white" : "border border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10"
            }`}
          >
            Not in FirstSignal
          </button>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            aria-label="Filter by source"
            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <option value="">All sources</option>
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-neutral-400">
          Show minor updates
          <Switch checked={showMinor} onChange={() => setShowMinor((v) => !v)} label="Show minor updates" />
        </label>
      </div>
      <p className="mt-2 text-xs text-gray-400 dark:text-neutral-500">Press j / k to move through the feed and Enter to open.</p>

      {items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-gray-200 px-6 py-12 text-center dark:border-neutral-800">
          <p className="text-sm text-gray-500 dark:text-neutral-400">{notInFs ? "Everyone in this range is already in FirstSignal or tracked." : source ? `Nothing from “${source}” in this range.` : EMPTY[type]}</p>
        </div>
      ) : (
        buckets.map(([bucket, list]) => (
          <section key={bucket} className="mt-7">
            <h2 className="text-sm font-medium text-gray-950 dark:text-neutral-50">{bucket}</h2>
            <ul className="mt-2">
              {list.map(({ item, index }) => {
                const focused = index === focus;
                return (
                  <li key={item.key} data-feed-index={index}>
                    {item.kind === "move" ? (
                      <MoveRow item={item} focused={focused} />
                    ) : item.kind === "rollup" ? (
                      <RollupRow rollup={item.rollup} focused={focused} expanded={expanded.has(item.key)} onToggle={() => toggle(item.key)} />
                    ) : item.kind === "minor" ? (
                      <MinorRow item={item} focused={focused} expanded={expanded.has(item.key)} onToggle={() => toggle(item.key)} />
                    ) : (
                      <CompanyRow item={item} focused={focused} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
