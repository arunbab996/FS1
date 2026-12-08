import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { TIER_LABEL, TIERS, type Researcher } from "../types";
import { CITE_STEPS, H_STEPS, SENIORITIES, SENIORITY_LABEL, SIGNALS, compact, institutionsOf, passes, type Filters } from "../view";

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-gray-100 px-5 py-4 last:border-b-0 dark:border-neutral-800">
      <legend className="float-left mb-2.5 flex w-full items-baseline justify-between text-xs font-semibold text-gray-900 dark:text-neutral-100">
        {title}
        {hint && <span className="font-normal text-gray-400">{hint}</span>}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

const option = (on: boolean, disabled = false) =>
  `inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
    on
      ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
      : `border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 ${disabled ? "opacity-40" : ""}`
  }`;
const num = (on: boolean) => `tabular-nums ${on ? "opacity-70" : "text-gray-400"}`;

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

/** Every way to narrow the list, in one panel. Each option shows how many people it would leave. */
export function FilterPanel({ all, value, onChange, onClose, resultCount }: { all: Researcher[]; value: Filters; onChange: (f: Filters) => void; onClose: () => void; resultCount: number }) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const [instQuery, setInstQuery] = useState("");

  const counts = useMemo(() => {
    const pool = (skip: Parameters<typeof passes>[2]) => all.filter((r) => passes(r, value, skip));
    const tierPool = pool("tiers");
    const senPool = pool("seniority");
    const sigPool = pool("signals");
    const hPool = pool("minH");
    const citePool = pool("minCites");
    const instPool = pool("institution");
    const inst = new Map<string, number>();
    for (const r of instPool) for (const i of institutionsOf(r)) inst.set(i, (inst.get(i) ?? 0) + 1);
    return {
      tiers: Object.fromEntries(TIERS.map((t) => [t, tierPool.filter((r) => r.tier === t).length])),
      seniority: Object.fromEntries(SENIORITIES.map((s) => [s, senPool.filter((r) => r.seniority === s).length])),
      signals: Object.fromEntries(SIGNALS.map((s) => [s.id, sigPool.filter(s.test).length])),
      h: H_STEPS.map((n) => hPool.filter((r) => (r.h_index ?? 0) >= n).length),
      cites: CITE_STEPS.map((n) => citePool.filter((r) => (r.citations_last_year ?? 0) >= n).length),
      institutions: [...inst.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    };
  }, [all, value]);

  const instMatches = useMemo(() => {
    const q = instQuery.trim().toLowerCase();
    return counts.institutions.filter(([name]) => !q || name.toLowerCase().includes(q)).slice(0, 8);
  }, [counts.institutions, instQuery]);

  return (
    <div role="dialog" aria-label="Filters" className="absolute top-full right-0 z-30 mt-2 flex max-h-[min(640px,75vh)] w-[400px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Group title="Lane" hint="Any of">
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

        <Group title="Classification" hint="All of">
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
          {value.institution ? (
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-gray-900 py-1 pr-1 pl-2.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
              <span className="truncate">{value.institution}</span>
              <button type="button" aria-label="Clear institution" onClick={() => set({ institution: null })} className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-white/15 dark:hover:bg-black/10">
                <X className="h-3 w-3" />
              </button>
            </span>
          ) : (
            <>
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gray-400" />
                <input
                  value={instQuery}
                  onChange={(e) => setInstQuery(e.target.value)}
                  placeholder="Find a university or lab"
                  aria-label="Find an institution"
                  className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                />
              </label>
              <ul className="mt-1.5">
                {instMatches.map(([name, n]) => (
                  <li key={name}>
                    <button type="button" onClick={() => set({ institution: name })} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-800">
                      <span className="truncate">{name}</span>
                      <span className="shrink-0 text-gray-400 tabular-nums">{n}</span>
                    </button>
                  </li>
                ))}
                {!instMatches.length && <li className="px-2 py-1 text-xs text-gray-400">No matching institution</li>}
              </ul>
            </>
          )}
        </Group>

        <Group title="h-index" hint="At least">
          <div className="flex flex-wrap gap-1.5">
            {H_STEPS.map((n, i) => (
              <button key={n} type="button" aria-pressed={value.minH === n} onClick={() => set({ minH: n })} className={option(value.minH === n)}>
                {n ? `${n}+` : "Any"} <span className={num(value.minH === n)}>{counts.h[i]}</span>
              </button>
            ))}
          </div>
        </Group>

        <Group title="Citations last year" hint="At least">
          <div className="flex flex-wrap gap-1.5">
            {CITE_STEPS.map((n, i) => (
              <button key={n} type="button" aria-pressed={value.minCites === n} onClick={() => set({ minCites: n })} className={option(value.minCites === n)}>
                {n ? `${compact(n)}+` : "Any"} <span className={num(value.minCites === n)}>{counts.cites[i]}</span>
              </button>
            ))}
          </div>
        </Group>

        <Group title="Data quality">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-gray-700 select-none dark:text-neutral-200">
            <span>
              Show flagged profiles
              <span className="block text-gray-400">Possibly merged or duplicated in OpenAlex</span>
            </span>
            <span className="relative inline-flex shrink-0">
              <input type="checkbox" role="switch" checked={value.showFlagged} onChange={(e) => set({ showFlagged: e.target.checked })} className="peer sr-only" />
              <span className="h-5 w-9 rounded-full bg-gray-200 transition-colors peer-checked:bg-gray-900 peer-focus-visible:ring-2 peer-focus-visible:ring-gray-400 dark:bg-neutral-700 dark:peer-checked:bg-neutral-100" />
              <span className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4 dark:peer-checked:bg-neutral-950" />
            </span>
          </label>
        </Group>
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-gray-100 bg-gray-50/70 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900">
        <button
          type="button"
          onClick={() => onChange({ ...value, tiers: [], signals: [], seniority: [], institution: null, minH: 0, minCites: 0, showFlagged: false })}
          className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          Reset
        </button>
        <button type="button" onClick={onClose} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white">
          <Check className="h-3.5 w-3.5" /> Show {resultCount} {resultCount === 1 ? "researcher" : "researchers"}
        </button>
      </div>
    </div>
  );
}
