import { Calendar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isoDay, shortDate, type DateRange } from "../dateRange";

const pill = (on: boolean) =>
  `cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${on ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-700 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"}`;
const dateInput =
  "w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:[color-scheme:dark]";

/** Last 7 days / Last 30 days / Custom (a small popover with From and To). */
export function DateFilter({
  value,
  onChange,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
}) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);
  const ref = useRef<HTMLDivElement>(null);
  const today = isoDay(Date.now());

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const valid = from && to && from <= to;
  const custom = value.preset === "custom";

  return (
    <div
      ref={ref}
      className="relative inline-flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-neutral-800"
      role="group"
      aria-label="Date range"
    >
      <button
        type="button"
        className={pill(value.preset === "7d")}
        aria-pressed={value.preset === "7d"}
        onClick={() => onChange({ ...value, preset: "7d" })}
      >
        Last 7 days
      </button>
      <button
        type="button"
        className={pill(value.preset === "30d")}
        aria-pressed={value.preset === "30d"}
        onClick={() => onChange({ ...value, preset: "30d" })}
      >
        Last 30 days
      </button>
      <button
        type="button"
        className={`${pill(custom)} inline-flex items-center gap-1`}
        aria-pressed={custom}
        aria-expanded={open}
        onClick={() => {
          setFrom(value.from);
          setTo(value.to);
          setOpen((v) => !v);
        }}
      >
        <Calendar className="h-3 w-3" />
        {custom
          ? value.from === value.to
            ? shortDate(value.from)
            : `${shortDate(value.from)} – ${shortDate(value.to)}`
          : "Custom"}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-3 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              From
              <input
                type="date"
                value={from}
                max={to || today}
                onChange={(e) => setFrom(e.target.value)}
                className={`${dateInput} mt-1`}
              />
            </label>
            <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              To
              <input
                type="date"
                value={to}
                min={from}
                max={today}
                onChange={(e) => setTo(e.target.value)}
                className={`${dateInput} mt-1`}
              />
            </label>
          </div>
          {!valid && (
            <p className="mt-2 text-[11px] text-rose-600">
              Pick a start date on or before the end date.
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => {
                onChange({ preset: "custom", from, to });
                setOpen(false);
              }}
              className="cursor-pointer rounded-lg bg-gray-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:cursor-default disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
