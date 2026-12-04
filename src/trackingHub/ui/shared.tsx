import { Check, MoreHorizontal } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { Importance, Role, TrackedPerson, Watch } from "../types";

/** Renders **bold** spans in a summary: person and company names. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-medium text-gray-950 dark:text-neutral-50">
            {part}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

const DOT: Record<Importance, string> = {
  high: "bg-rose-500 ring-4 ring-rose-100 dark:ring-rose-500/20",
  medium: "bg-amber-400",
  low: "bg-gray-300 dark:bg-neutral-600",
};

export function ImportanceDot({ importance }: { importance: Importance }) {
  return <span title={`${importance[0].toUpperCase()}${importance.slice(1)} importance`} className={`inline-block h-2 w-2 shrink-0 rounded-full ${DOT[importance]}`} />;
}

export function SourceChip({ person }: { person: TrackedPerson }) {
  const label = person.source.type === "passed" && person.passed ? `Passed · ${person.passed.by}` : person.source.label;
  return <span className="inline-flex max-w-[180px] truncate rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">{label}</span>;
}

export function RoleChips({ roles }: { roles: Role[] }) {
  return (
    <span className="inline-flex gap-1">
      {roles.map((r) => (
        <span
          key={r}
          className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
            r === "talent" ? "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" : "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
          }`}
        >
          {r === "talent" ? "Talent" : "Network"}
        </span>
      ))}
    </span>
  );
}

export function WatchChips({ watch }: { watch: Watch }) {
  const on = (Object.keys(watch) as (keyof Watch)[]).filter((k) => watch[k]);
  if (!on.length) return <span className="text-xs text-gray-400">Nothing</span>;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {on.map((k) => (
        <span key={k} className="rounded-md border border-gray-200 px-1.5 py-0.5 text-[11px] text-gray-600 capitalize dark:border-neutral-700 dark:text-neutral-300">
          {k}
        </span>
      ))}
    </span>
  );
}

export function InFsChip({ inFirstSignal, tracked }: { inFirstSignal: boolean; tracked?: boolean }) {
  if (tracked) return <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">Tracked</span>;
  return inFirstSignal ? (
    <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:border-neutral-700 dark:text-neutral-300">In FirstSignal</span>
  ) : (
    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Not in FirstSignal</span>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full px-0.5 transition-colors ${checked ? "bg-gray-950 dark:bg-neutral-100" : "bg-gray-200 dark:bg-neutral-700"}`}
    >
      <span className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform dark:bg-neutral-950 ${checked ? "translate-x-4" : ""}`} />
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, size = "md" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: "sm" | "md" }) {
  return (
    <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-neutral-800">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg font-medium ${size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm"} ${
            value === o.value ? "bg-white text-gray-950 shadow-sm dark:bg-neutral-950 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A small overflow menu: "..." that opens a list of actions. */
export function OverflowMenu({ items, label = "More actions" }: { items: { label: string; onClick: () => void; danger?: boolean }[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-1 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-800">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                it.onClick();
              }}
              className={`block w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-neutral-700 ${it.danger ? "text-rose-600" : "text-gray-700 dark:text-neutral-200"}`}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SentChip() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
      <Check className="h-3.5 w-3.5" /> Sent to Inbox
    </span>
  );
}
