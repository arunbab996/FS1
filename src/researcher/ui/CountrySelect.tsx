import { Check, ChevronDown, Globe2, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { countryFlag, countryLabel, type Country } from "../types";

/** Country picker that scales past a handful of countries: a button and a searchable menu with counts. */
export function CountrySelect({ value, onChange, counts }: { value: Country | null; onChange: (c: Country | null) => void; counts: [Country, number][] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const total = counts.reduce((n, [, c]) => n + c, 0);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const needle = q.trim().toLowerCase();
  const list = counts.filter(([c]) => !needle || countryLabel(c).toLowerCase().includes(needle) || c.toLowerCase() === needle);
  const choose = (c: Country | null) => {
    onChange(c);
    setOpen(false);
    setQ("");
  };
  const row = (on: boolean) =>
    `flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm ${on ? "bg-gray-100 font-medium text-gray-950 dark:bg-neutral-800 dark:text-neutral-50" : "text-gray-700 hover:bg-gray-50 dark:text-neutral-200 dark:hover:bg-neutral-900"}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Country"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm font-medium dark:bg-neutral-900 ${
          value ? "border-gray-900 text-gray-950 dark:border-neutral-200 dark:text-neutral-50" : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:text-neutral-200"
        }`}
      >
        {value ? <span aria-hidden>{countryFlag(value)}</span> : <Globe2 className="h-4 w-4 text-gray-400" />}
        {value ? countryLabel(value) : "All countries"}
        <ChevronDown className="h-4 w-4 text-gray-400" />
      </button>
      {open && (
        <div className="rs-row-in absolute top-full right-0 z-40 mt-1.5 w-64 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-950">
          {counts.length > 6 && (
            <label className="relative mb-1 flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-gray-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && list[0] && choose(list[0][0])}
                placeholder="Find a country"
                aria-label="Find a country"
                className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pr-2 pl-8 text-sm outline-none focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              />
            </label>
          )}
          <ul role="listbox" aria-label="Countries" className="max-h-72 overflow-y-auto">
            {!needle && (
              <li>
                <button type="button" role="option" aria-selected={!value} onClick={() => choose(null)} className={row(!value)}>
                  <Globe2 className="h-4 w-4 text-gray-400" />
                  <span className="flex-1">All countries</span>
                  <span className="text-xs text-gray-400 tabular-nums">{total.toLocaleString("en-US")}</span>
                  {!value && <Check className="h-3.5 w-3.5" />}
                </button>
              </li>
            )}
            {list.map(([c, n]) => (
              <li key={c}>
                <button type="button" role="option" aria-selected={value === c} onClick={() => choose(c)} className={row(value === c)}>
                  <span aria-hidden className="w-4 text-center">{countryFlag(c)}</span>
                  <span className="flex-1 truncate">{countryLabel(c)}</span>
                  <span className="text-xs text-gray-400 tabular-nums">{n.toLocaleString("en-US")}</span>
                  {value === c && <Check className="h-3.5 w-3.5" />}
                </button>
              </li>
            ))}
            {!list.length && <li className="px-2.5 py-2 text-sm text-gray-400">No country matches</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
