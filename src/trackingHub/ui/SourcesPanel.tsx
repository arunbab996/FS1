import { X } from "lucide-react";
import { useEffect } from "react";
import { allSources, isSourceActive, sourceLabel, trackedPeople, type Ctx } from "../selectors";
import { setSourceActive } from "../store";
import type { SourceType } from "../types";
import { Switch } from "./shared";

const TYPE_LABEL: Record<SourceType, string> = {
  passed: "Rule",
  scout_list: "Scout list",
  sales_nav: "Sales Nav search",
  crosshair: "Crosshair",
  manual: "Manual",
  firm: "Investor Tracking",
};

/** Every way people get into Tracking, with counts and an on/off switch. Replaces Manage Source. */
export function SourcesPanel({ ctx, onClose }: { ctx: Ctx; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const people = trackedPeople(ctx);
  const countFor = (label: string, type: SourceType) =>
    people.filter((p) => (type === "passed" ? p.source.type === "passed" : type === "firm" ? p.source.type === "firm" : sourceLabel(p) === label)).length;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col bg-white shadow-2xl dark:bg-neutral-950" role="dialog" aria-label="Sources">
        <header className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Sources</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">How people get into Tracking. Switch one off to pause its updates.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>
        <ul className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto dark:divide-neutral-800">
          {allSources(ctx).map((s) => {
            const active = isSourceActive(ctx, s.id);
            return (
              <li key={s.id} className={`flex items-center gap-3 px-5 py-3.5 ${active ? "" : "opacity-60"}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-950 dark:text-neutral-50">{s.isRule ? "Auto-track passed signals" : s.label}</p>
                  <p className="text-xs text-gray-500 dark:text-neutral-400">
                    {TYPE_LABEL[s.type]} · {countFor(s.label, s.type)} people · {s.isRule ? "Anyone the team passes on" : `Owner ${s.owner}`}
                  </p>
                </div>
                <Switch checked={active} onChange={() => setSourceActive(s.id, !active)} label={`${s.label} active`} />
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
