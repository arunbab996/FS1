import { ChevronsRight, Radar } from "lucide-react";
import type { CirclingFirm } from "../circling";
import { FIRM_STAGE_LABEL } from "../types";

export function WhosCircling({ firms, active, onPick, onCollapse }: { firms: CirclingFirm[]; active: string | null; onPick: (firm: string | null) => void; onCollapse: () => void }) {
  const max = Math.max(1, ...firms.map((f) => f.connections));
  return (
    <aside aria-label="Who's circling" className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-950 dark:text-neutral-50">
          <Radar className="h-4 w-4 text-gray-400" /> Who's circling
        </h2>
        <button type="button" onClick={onCollapse} aria-label="Collapse Who's circling" className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800">
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">Funds with the most new researcher connections this week.</p>
      {firms.length === 0 ? (
        <p className="mt-4 text-xs text-gray-400">No fund connections in the last 7 days.</p>
      ) : (
        <ul className="mt-3 space-y-0.5">
          {firms.slice(0, 8).map((f) => {
            const on = active === f.firm;
            return (
              <li key={f.firm}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(on ? null : f.firm)}
                  className={`w-full cursor-pointer rounded-lg px-2 py-1.5 text-left ${on ? "bg-gray-900 text-white dark:bg-neutral-100 dark:text-neutral-950" : "hover:bg-gray-50 dark:hover:bg-neutral-800"}`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] font-medium">{f.firm}</span>
                    <span className={`shrink-0 text-xs tabular-nums ${on ? "" : "text-gray-500 dark:text-neutral-400"}`}>{f.connections}</span>
                  </span>
                  <span className={`mt-1 flex items-center gap-2 text-[11px] ${on ? "opacity-80" : "text-gray-400"}`}>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-800">
                      <span className="block h-full rounded-full bg-sky-500" style={{ width: `${(f.connections / max) * 100}%` }} />
                    </span>
                    {FIRM_STAGE_LABEL[f.stage]} · {f.researchers} {f.researchers === 1 ? "person" : "people"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
