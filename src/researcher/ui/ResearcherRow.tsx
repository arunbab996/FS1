import type { Researcher } from "../types";
import { ROW_GRID, compact, institutionOf, rankLabel } from "../view";
import { InitialsAvatar, TopicChip } from "./bits";

/** One row: who, where, what they work on, and two numbers. */
export function ResearcherRow({ r, onOpen, active }: { r: Researcher; onOpen: () => void; active: boolean }) {
  const inst = institutionOf(r);
  const startup = r.startups[0];
  return (
    <div
      role="button"
      tabIndex={0}
      data-author={r.author_id}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`${ROW_GRID} cursor-pointer border-b border-gray-100 px-5 py-2.5 outline-none last:border-b-0 hover:bg-gray-50 focus-visible:bg-gray-50 dark:border-neutral-800/80 dark:hover:bg-neutral-900 dark:focus-visible:bg-neutral-900 ${active ? "bg-gray-50 dark:bg-neutral-900" : ""}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar r={r} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{r.name}</p>
          <p className="truncate text-xs text-gray-500 tabular-nums dark:text-neutral-400">{rankLabel(r)}</p>
        </div>
      </div>

      <div className="min-w-0">
        <p className="truncate text-[13px] text-gray-800 dark:text-neutral-200" title={inst ?? undefined}>
          {inst ?? <span className="text-gray-400">–</span>}
        </p>
        {startup && (
          <p className="truncate text-xs text-amber-700 dark:text-amber-300" title={`Startup on their papers: ${r.startups.join(", ")}`}>
            Startup: {startup}
          </p>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-1 overflow-hidden">
        {r.top_topics[0] && (
          <span className="flex min-w-0 max-w-full shrink-0">
            <TopicChip title={r.top_topics[0]} fit>
              {r.top_topics[0]}
            </TopicChip>
          </span>
        )}
        {r.top_topics[1] && (
          <TopicChip title={r.top_topics[1]} fit>
            {r.top_topics[1]}
          </TopicChip>
        )}
      </div>

      <p className="text-right text-sm text-gray-800 tabular-nums dark:text-neutral-200">{r.h_index ?? <span className="text-gray-300">–</span>}</p>
      <p className="text-right text-sm font-medium text-gray-950 tabular-nums dark:text-neutral-50">{compact(r.citations_last_year)}</p>
    </div>
  );
}
