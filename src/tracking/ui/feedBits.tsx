import type { LucideIcon } from "lucide-react";
import { EyeOff, SearchX } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Avatar } from "./common";

/** An avatar with a small coloured icon in the corner saying what happened (job change, comment...). */
export function BadgedAvatar({ name, size = 44, icon: Icon, tone, label }: { name: string; size?: number; icon: LucideIcon; tone: string; label: string }) {
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar name={name} size={size} />
      <span title={label} className={`absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white dark:ring-neutral-950 ${tone}`}>
        <Icon className="h-3 w-3" />
      </span>
    </span>
  );
}

/** Pill filters that show how many items each one holds. */
export function CountChips<T extends string>({ options, value, onChange }: { options: { id: T; label: string; count: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${on ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}
          >
            {o.label}
            <span className={`tabular-nums ${on ? "text-white/60 dark:text-neutral-900/60" : "text-gray-400 dark:text-neutral-500"}`}>{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A day of the feed ("Today", "Yesterday"...) as one card with a count. */
export function DayCard({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-950 dark:text-neutral-50">
        {title}
        <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-500 tabular-nums dark:bg-neutral-800 dark:text-neutral-400">{count}</span>
      </h2>
      <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-950">{children}</ul>
    </section>
  );
}

export function EmptyFeed({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-gray-200 px-6 py-12 text-center dark:border-neutral-800">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-neutral-800">
        <SearchX className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-gray-900 dark:text-neutral-100">{text}</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400">Try a wider date range or fewer filters.</p>
      <button type="button" onClick={onClear} className="mt-4 cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
        Clear filters
      </button>
    </div>
  );
}

/**
 * A short row of standout cards above the feed ("Worth a look", "Getting attention"). Hidden by
 * default behind a small button, so it can be shown on demand (e.g. in a demo); the choice is remembered.
 */
export function Highlights({ id, icon: Icon, title, hint, count, children }: { id: string; icon: LucideIcon; title: string; hint: string; count: number; children: ReactNode }) {
  const key = `fs_highlights_${id}`;
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const toggle = () => {
    setOpen((v) => {
      try {
        localStorage.setItem(key, v ? "0" : "1");
      } catch {
        /* private mode: just don't remember */
      }
      return !v;
    });
  };
  if (!open)
    return (
      <button
        type="button"
        onClick={toggle}
        aria-expanded={false}
        className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50/60 px-3 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20"
      >
        <Icon className="h-3.5 w-3.5" /> Show {title.toLowerCase()} <span className="text-violet-400 tabular-nums dark:text-violet-400/70">{count}</span>
      </button>
    );
  return (
    <section className="mt-6">
      <h2 className="flex items-center gap-1.5 text-sm font-medium text-gray-950 dark:text-neutral-50">
        <Icon className="h-4 w-4 text-violet-500" />
        {title}
        <span className="font-normal text-gray-400 dark:text-neutral-500">· {hint}</span>
        <button type="button" onClick={toggle} aria-expanded className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-normal text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100">
          <EyeOff className="h-3.5 w-3.5" /> Hide
        </button>
      </h2>
      <div className="mt-2 grid gap-3 md:grid-cols-3">{children}</div>
    </section>
  );
}

export const highlightCard =
  "flex flex-col rounded-2xl border border-gray-200 bg-gradient-to-b from-violet-50/60 to-white p-4 dark:border-neutral-800 dark:from-violet-500/[0.07] dark:to-neutral-950";

/** Keeps the filters in view while the feed scrolls. */
export function StickyFilters({ children }: { children: ReactNode }) {
  return <div className="sticky top-0 z-20 -mx-3 mt-3 bg-white/85 px-3 pt-1 pb-3 backdrop-blur dark:bg-neutral-950/85">{children}</div>;
}
