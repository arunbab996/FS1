import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { TIER_LABEL, TIERS, type Researcher } from "../types";
import { METRICS, RANGE_OPS, SENIORITIES, SENIORITY_LABEL, SIGNALS, clearPanel, institutionsOf, passes, type Filters, type MetricKey, type Range } from "../view";
import { InstitutionLogo } from "./bits";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs font-semibold text-gray-900 dark:text-neutral-100">{title}</p>
      {children}
    </div>
  );
}

const option = (on: boolean, disabled = false) =>
  `inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
    on
      ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
      : `border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 ${disabled ? "opacity-40" : ""}`
  }`;
const num = (on: boolean) => `tabular-nums ${on ? "opacity-70" : "text-gray-400"}`;
const input =
  "w-full rounded-lg border border-gray-200 bg-white py-1.5 text-xs text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function SelectedChips({ items, onRemove }: { items: string[]; onRemove: (v: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((v) => (
        <span key={v} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-gray-900 py-0.5 pr-0.5 pl-2 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
          <span className="truncate">{v}</span>
          <button type="button" aria-label={`Remove ${v}`} onClick={() => onRemove(v)} className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-white/15 dark:hover:bg-black/10">
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
    </div>
  );
}

/**
 * Type to search. Suggestions appear only while typing. With `freeText`, Enter adds what was
 * typed as a keyword; otherwise Enter picks the first suggestion.
 */
function Typeahead({ label, placeholder, options, onAdd, freeText }: { label: string; placeholder: string; options: [string, number][]; onAdd: (v: string) => void; freeText?: boolean }) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? options.filter(([name]) => name.toLowerCase().includes(t)).slice(0, 6) : [];
  }, [options, q]);
  const add = (v: string) => {
    onAdd(v);
    setQ("");
  };
  const open = focused && q.trim().length > 0;
  return (
    <div className="relative">
      <label className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gray-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            clearTimeout(blurTimer.current);
            setFocused(true);
          }}
          onBlur={() => (blurTimer.current = setTimeout(() => setFocused(false), 120))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && q.trim()) {
              e.preventDefault();
              add(freeText ? q.trim() : (matches[0]?.[0] ?? ""));
            }
            if (e.key === "Escape" && q) {
              e.stopPropagation();
              setQ("");
            }
          }}
          placeholder={placeholder}
          aria-label={label}
          className={`${input} pr-2.5 pl-8`}
        />
      </label>
      {open && (
        <ul role="listbox" className="absolute top-full right-0 left-0 z-10 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          {freeText && (
            <li>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => add(q.trim())} className="block w-full cursor-pointer truncate px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-800">
                Any topic containing <span className="font-medium text-gray-950 dark:text-neutral-50">“{q.trim()}”</span>
              </button>
            </li>
          )}
          {matches.map(([name, n]) => (
            <li key={name}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => add(name)} className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-800">
                <span className="truncate">{name}</span>
                <span className="shrink-0 text-gray-400 tabular-nums">{n}</span>
              </button>
            </li>
          ))}
          {!freeText && !matches.length && <li className="px-3 py-1.5 text-xs text-gray-400">No match</li>}
        </ul>
      )}
    </div>
  );
}

/** One number filter: pick a comparison, type a value (two values for "between"). */
/** One number filter on a single line: a small comparison picker joined to the value box. */
function RangeRow({ label, year, value, onChange }: { label: string; year?: boolean; value: Range | undefined; onChange: (r: Range) => void }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menu]);
  const parse = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));
  const cur: Range = value ?? { op: "gte", a: null, b: null };
  const op = RANGE_OPS.find((o) => o.op === cur.op)!;
  const on = cur.a !== null;
  const field =
    "min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-gray-900 tabular-nums outline-none placeholder:text-gray-400 dark:text-neutral-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
  return (
    <div className="flex items-center gap-3">
      <span className={`min-w-0 flex-1 truncate text-xs ${on ? "font-medium text-gray-950 dark:text-neutral-50" : "text-gray-600 dark:text-neutral-300"}`}>{label}</span>
      <div
        ref={ref}
        className={`relative flex w-[176px] shrink-0 items-center rounded-lg border bg-white transition-colors focus-within:border-gray-400 dark:bg-neutral-950 ${
          on ? "border-gray-300 dark:border-neutral-600" : "border-gray-200 dark:border-neutral-700"
        }`}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu}
          aria-label={`${label}: ${op.label}`}
          title={op.label}
          onClick={() => setMenu((v) => !v)}
          className="flex h-full shrink-0 cursor-pointer items-center gap-0.5 rounded-l-lg border-r border-gray-200 px-2 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
        >
          <span className="w-3 text-center">{op.symbol}</span>
          <ChevronDown className="h-3 w-3 text-gray-400" />
        </button>
        {cur.op === "between" ? (
          <>
            <input type="number" inputMode="numeric" value={cur.a ?? ""} onChange={(e) => onChange({ ...cur, a: parse(e.target.value) })} placeholder="From" aria-label={`${label} from`} className={`${field} pr-1`} />
            <span className="text-xs text-gray-300">–</span>
            <input type="number" inputMode="numeric" value={cur.b ?? ""} onChange={(e) => onChange({ ...cur, b: parse(e.target.value) })} placeholder="To" aria-label={`${label} to`} className={`${field} pl-1`} />
          </>
        ) : (
          <input type="number" inputMode="numeric" value={cur.a ?? ""} onChange={(e) => onChange({ ...cur, a: parse(e.target.value) })} placeholder={year ? "Year" : "Any"} aria-label={`${label} value`} className={field} />
        )}
        {menu && (
          <div role="menu" className="absolute top-full left-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
            {RANGE_OPS.map((o) => (
              <button
                key={o.op}
                type="button"
                role="menuitemradio"
                aria-checked={o.op === cur.op}
                onClick={() => {
                  onChange({ ...cur, op: o.op });
                  setMenu(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-neutral-800 ${o.op === cur.op ? "font-medium text-gray-950 dark:text-neutral-50" : "text-gray-600 dark:text-neutral-300"}`}
              >
                <span className="w-3 text-center font-semibold">{o.symbol}</span>
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** A dropdown of every institution in the data, with a search box and counts. Multi-select. */
function InstitutionSelect({ options, selected, onChange }: { options: [string, number][]; selected: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return options.filter(([n]) => !t || n.toLowerCase().includes(t));
  }, [options, q]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${input} flex cursor-pointer items-center justify-between gap-2 px-2.5 text-left`}
      >
        <span className={selected.length ? "text-gray-900 dark:text-neutral-100" : "text-gray-400"}>
          {selected.length ? `${selected.length} selected` : `All institutions (${options.length})`}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full right-0 left-0 z-10 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <label className="relative flex items-center border-b border-gray-100 dark:border-neutral-800">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-gray-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search institutions" aria-label="Search institutions" className="w-full bg-transparent py-2 pr-3 pl-8 text-xs text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100" />
          </label>
          <ul role="listbox" aria-multiselectable className="max-h-56 overflow-y-auto overscroll-contain py-1">
            {list.map(([name, n]) => {
              const on = selected.includes(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => onChange(on ? selected.filter((x) => x !== name) : [...selected, name])}
                    className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${on ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950" : "border-gray-300 dark:border-neutral-600"}`}>
                      {on && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <InstitutionLogo name={name} size={16} />
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    <span className="shrink-0 text-gray-400 tabular-nums">{n}</span>
                  </button>
                </li>
              );
            })}
            {!list.length && <li className="px-3 py-2 text-xs text-gray-400">No matching institution</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Every way to narrow the list, in one panel. Options show how many people they would leave. */
export function FilterPanel({ all, value, onChange, onClose, resultCount }: { all: Researcher[]; value: Filters; onChange: (f: Filters) => void; onClose: () => void; resultCount: number }) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const setMetric = (key: MetricKey, r: Range) => set({ metrics: { ...value.metrics, [key]: r } });

  const counts = useMemo(() => {
    const pool = (skip: Parameters<typeof passes>[2]) => all.filter((r) => passes(r, value, skip));
    const tierPool = pool("tiers");
    const senPool = pool("seniority");
    const sigPool = pool("signals");
    const inst = new Map<string, number>();
    for (const r of pool("institutions")) for (const i of institutionsOf(r)) inst.set(i, (inst.get(i) ?? 0) + 1);
    const topics = new Map<string, number>();
    for (const r of pool("topics")) for (const t of r.top_topics) topics.set(t, (topics.get(t) ?? 0) + 1);
    const byCount = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return {
      tiers: Object.fromEntries(TIERS.map((t) => [t, tierPool.filter((r) => r.tier === t).length])),
      seniority: Object.fromEntries(SENIORITIES.map((s) => [s, senPool.filter((r) => r.seniority === s).length])),
      signals: Object.fromEntries(SIGNALS.map((s) => [s.id, sigPool.filter(s.test).length])),
      institutionsAll: byCount(inst),
      topics: byCount(topics).filter(([n]) => !value.topics.includes(n)),
    };
  }, [all, value]);

  return (
    <div role="dialog" aria-label="Filters" className="absolute top-full right-0 z-30 mt-2 w-[820px] max-w-[calc(100vw-3rem)] rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-x-8 px-6 py-5">
        <div className="space-y-5">
          <Group title="Lane">
            <div className="flex flex-wrap gap-1.5">
              {TIERS.map((t) => {
                const on = value.tiers.includes(t);
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => set({ tiers: toggle(value.tiers, t) })} className={option(on, !counts.tiers[t])}>
                    {TIER_LABEL[t]} <span className={num(on)}>{counts.tiers[t]}</span>
                  </button>
                );
              })}
            </div>
          </Group>

          <Group title="Seniority">
            <div className="flex flex-wrap gap-1.5">
              {SENIORITIES.map((s) => {
                const on = value.seniority.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => set({ seniority: toggle(value.seniority, s) })} className={option(on)}>
                    {SENIORITY_LABEL[s]} <span className={num(on)}>{counts.seniority[s]}</span>
                  </button>
                );
              })}
            </div>
          </Group>


          <Group title="Institution">
            <InstitutionSelect options={counts.institutionsAll} selected={value.institutions} onChange={(institutions) => set({ institutions })} />
            <SelectedChips items={value.institutions} onRemove={(v) => set({ institutions: value.institutions.filter((x) => x !== v) })} />
          </Group>

          <Group title="Topics">
            <Typeahead label="Search topics" placeholder="Type a keyword, e.g. robotics, medical, LLM" options={counts.topics} onAdd={(v) => v && !value.topics.includes(v) && set({ topics: [...value.topics, v] })} freeText />
            <SelectedChips items={value.topics} onRemove={(v) => set({ topics: value.topics.filter((x) => x !== v) })} />
          </Group>
        </div>

        <div className="space-y-5">
          <Group title="Research numbers">
          <div className="space-y-2">
            {METRICS.map((m) => (
              <RangeRow key={m.key} label={m.label} year={m.year} value={value.metrics[m.key]} onChange={(r) => setMetric(m.key, r)} />
            ))}
          </div>
        </Group>
          <Group title="Companies on their papers">
            <div className="flex flex-wrap gap-1.5">
              {SIGNALS.map((s) => {
                const on = value.signals.includes(s.id);
                return (
                  <button key={s.id} type="button" aria-pressed={on} onClick={() => set({ signals: toggle(value.signals, s.id) })} className={option(on, !counts.signals[s.id])}>
                    {s.label} <span className={num(on)}>{counts.signals[s.id]}</span>
                  </button>
                );
              })}
            </div>
          </Group>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-b-2xl border-t border-gray-100 bg-gray-50/70 px-6 py-3 dark:border-neutral-800 dark:bg-neutral-900">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-gray-700 select-none dark:text-neutral-200">
          <span className="relative inline-flex shrink-0">
            <input type="checkbox" role="switch" checked={value.showFlagged} onChange={(e) => set({ showFlagged: e.target.checked })} className="peer sr-only" />
            <span className="h-5 w-9 rounded-full bg-gray-200 transition-colors peer-checked:bg-gray-900 peer-focus-visible:ring-2 peer-focus-visible:ring-gray-400 dark:bg-neutral-700 dark:peer-checked:bg-neutral-100" />
            <span className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4 dark:peer-checked:bg-neutral-950" />
          </span>
          <span title="Possibly merged or duplicated in OpenAlex">Show flagged profiles</span>
        </label>
        <span className="flex items-center gap-4">
          <button type="button" onClick={() => onChange(clearPanel(value))} className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100">
            Reset
          </button>
          <button type="button" onClick={onClose} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white">
            <Check className="h-3.5 w-3.5" /> Show {resultCount} {resultCount === 1 ? "researcher" : "researchers"}
          </button>
        </span>
      </div>
    </div>
  );
}
