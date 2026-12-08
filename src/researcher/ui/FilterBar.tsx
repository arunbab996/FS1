import { Check, ChevronDown, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { ME, OWNERS } from "../../trackingHub/data";
import { flagOf } from "../format";
import { NO_FILTERS, activeCount, type Filters } from "../filters";
import { AFFILIATION_LABEL, STAGES, type AffiliationType, type Researcher } from "../types";
import { menuItem, menuPanel, useDismiss } from "../popover";

interface Option<T> {
  value: T;
  label: string;
}

function Dropdown<T extends string>({ label, value, options, onChange }: { label: string; value: T | null; options: Option<T>[]; onChange: (v: T | null) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  const on = value !== null;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
          on
            ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        }`}
      >
        {label}
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>
      {open && (
        <div role="listbox" aria-label={label} className={`${menuPanel} left-0 max-h-72 overflow-y-auto`}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              className={menuItem}
              onClick={() => {
                onChange(o.value === value ? null : o.value);
                setOpen(false);
              }}
            >
              <Check className={`h-3.5 w-3.5 ${o.value === value ? "" : "invisible"}`} />
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const ownerLabel = (o: string) => (o === "me" ? "Me" : o === "unclaimed" ? "Unclaimed" : o);

/** Search, dropdown filters, the investor-activity toggle, and a row of removable chips for whatever is on. */
export function FilterBar({ all, value, onChange, hideStage }: { all: Researcher[]; value: Filters; onChange: (f: Filters) => void; hideStage?: boolean }) {
  const countries = [...new Set(all.map((r) => r.country))].sort();
  const fields = [...new Set(all.flatMap((r) => r.fields))].sort();
  const types = [...new Set(all.map((r) => r.affiliation.type))] as AffiliationType[];
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });

  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (value.q.trim()) chips.push({ key: "q", label: `"${value.q.trim()}"`, clear: () => set({ q: "" }) });
  if (value.firm) chips.push({ key: "firm", label: `Circled by ${value.firm}`, clear: () => set({ firm: null }) });
  if (value.country) chips.push({ key: "country", label: `${flagOf(value.country)} ${value.country}`, clear: () => set({ country: null }) });
  if (value.instType) chips.push({ key: "type", label: AFFILIATION_LABEL[value.instType], clear: () => set({ instType: null }) });
  if (value.field) chips.push({ key: "field", label: value.field, clear: () => set({ field: null }) });
  if (value.stage) chips.push({ key: "stage", label: `Stage: ${value.stage}`, clear: () => set({ stage: null }) });
  if (value.owner) chips.push({ key: "owner", label: `Owner: ${ownerLabel(value.owner)}`, clear: () => set({ owner: null }) });
  if (value.investorActive) chips.push({ key: "inv", label: "Has investor activity", clear: () => set({ investorActive: false }) });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[220px] flex-1 items-center sm:max-w-[300px]">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gray-400" />
          <input
            type="search"
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search name, institution or field"
            aria-label="Search researchers"
            className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </label>
        <Dropdown label="Country" value={value.country} options={countries.map((c) => ({ value: c, label: `${flagOf(c)} ${c}` }))} onChange={(country) => set({ country })} />
        <Dropdown label="Institution" value={value.instType} options={types.map((t) => ({ value: t, label: AFFILIATION_LABEL[t] }))} onChange={(instType) => set({ instType })} />
        <Dropdown label="Field" value={value.field} options={fields.map((f) => ({ value: f, label: f }))} onChange={(field) => set({ field })} />
        {!hideStage && <Dropdown label="Stage" value={value.stage} options={STAGES.map((s) => ({ value: s, label: s }))} onChange={(stage) => set({ stage })} />}
        <Dropdown
          label="Owner"
          value={value.owner}
          options={[
            { value: "me", label: "Me" },
            { value: "unclaimed", label: "Unclaimed" },
            ...OWNERS.filter((o) => o !== ME).map((o) => ({ value: o, label: o })),
          ]}
          onChange={(owner) => set({ owner })}
        />
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-xs font-medium text-gray-700 select-none dark:text-neutral-200">
          <span className="relative inline-flex">
            <input type="checkbox" role="switch" checked={value.investorActive} onChange={(e) => set({ investorActive: e.target.checked })} className="peer sr-only" />
            <span className="h-4 w-7 rounded-full bg-gray-200 transition-colors peer-checked:bg-gray-900 peer-focus-visible:ring-2 peer-focus-visible:ring-gray-400 dark:bg-neutral-700 dark:peer-checked:bg-neutral-100" />
            <span className="absolute top-0.5 left-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform peer-checked:translate-x-3 dark:peer-checked:bg-neutral-950" />
          </span>
          Has investor activity
        </label>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-gray-100 py-0.5 pr-1 pl-2.5 text-xs font-medium text-gray-700 dark:bg-neutral-800 dark:text-neutral-200">
              {c.label}
              <button type="button" aria-label={`Remove filter ${c.label}`} onClick={c.clear} className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-neutral-700">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {activeCount(value) > 1 && (
            <button type="button" onClick={() => onChange(NO_FILTERS)} className="cursor-pointer px-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100">
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
