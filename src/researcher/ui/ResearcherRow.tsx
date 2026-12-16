import { ChevronRight } from "lucide-react";
import type { Researcher } from "../types";
import { ROW_GRID, compact, institutionOf, relDate, shortDate } from "../view";
import { TIER_LABEL } from "../types";
import { InitialsAvatar, InstitutionLogo, TopicChip } from "./bits";

/** One row: who, where, what they work on, and how much they're cited. */
export function ResearcherRow({ r, onOpen, active, index }: { r: Researcher; onOpen: () => void; active: boolean; index: number }) {
  const inst = institutionOf(r);
  const startup = r.startups[0];
  const top = r.rank > 0 && r.rank <= 3;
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
      style={index < 24 ? { animationDelay: `${index * 18}ms` } : undefined}
      className={`${ROW_GRID} rs-row-in group relative cursor-pointer border-b border-gray-100 px-5 py-2.5 outline-none last:border-b-0 hover:bg-gray-50/80 focus-visible:bg-gray-50 dark:border-neutral-800/80 dark:hover:bg-neutral-900 dark:focus-visible:bg-neutral-900 ${active ? "bg-gray-50 dark:bg-neutral-900" : ""}`}
    >
      {/* Researcher */}
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar r={r} size={34} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{r.name}</p>
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
            {r.source === "manual" ? (
              <span className="shrink-0 rounded bg-sky-100 px-1 font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-200" title="Added by hand. Not ranked yet.">
                Added
              </span>
            ) : r.source === "evertrace" ? (
              <span className="shrink-0 rounded bg-violet-100 px-1 font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200" title="Tracked from Evertrace. Not ranked yet.">
                Evertrace
              </span>
            ) : (
              <span
                className={`shrink-0 rounded px-1 font-semibold tabular-nums ${
                  top ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" : "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300"
                }`}
              >
                #{r.rank}
              </span>
            )}
            <span className="truncate">{r.source === "manual" ? r.country : `${TIER_LABEL[r.tier]} · ${r.country}`}</span>
          </p>
        </div>
      </div>

      {/* Institution */}
      <div className="flex min-w-0 items-center gap-2.5">
        <InstitutionLogo name={inst} size={24} />
        <div className="min-w-0">
          <p className="line-clamp-2 text-[13px] leading-snug text-gray-800 dark:text-neutral-200" title={inst ?? undefined}>
            {inst ?? <span className="text-gray-400">–</span>}
          </p>
          {startup && (
            <p className="truncate text-xs font-medium text-amber-700 dark:text-amber-300" title={`Startup on their papers: ${r.startups.join(", ")}`}>
              Startup · {startup}
            </p>
          )}
        </div>
      </div>

      {/* Topics */}
      <div className="flex min-w-0 items-center gap-1 overflow-hidden">
        {r.top_topics[0] && (
          <span className="flex max-w-full min-w-0 shrink-0">
            <TopicChip title={r.top_topics[0]} fit>
              {r.top_topics[0]}
            </TopicChip>
          </span>
        )}
        {/* A second topic only when both fit; otherwise it would show as a stub like "M…". */}
        {r.top_topics[1] && r.top_topics[0].length + r.top_topics[1].length <= 46 && (
          <TopicChip title={r.top_topics[1]} fit>
            {r.top_topics[1]}
          </TopicChip>
        )}
      </div>

      {/* h-index */}
      <p className="text-right text-sm text-gray-700 tabular-nums dark:text-neutral-300">{r.h_index ?? <span className="text-gray-300">–</span>}</p>

      {/* Citations last year */}
      <p className="text-right text-sm font-semibold text-gray-950 tabular-nums dark:text-neutral-50">{compact(r.citations_last_year)}</p>

      {/* Added / last updated */}
      <p className="text-right text-xs whitespace-nowrap text-gray-500 tabular-nums dark:text-neutral-400" title={r.added_on ? new Date(r.added_on).toLocaleString() : undefined}>
        {shortDate(r.added_on)}
      </p>
      <p className="text-right text-xs whitespace-nowrap text-gray-500 tabular-nums dark:text-neutral-400" title={r.updated_on ? new Date(r.updated_on).toLocaleString() : undefined}>
        {relDate(r.updated_on)}
      </p>

      <ChevronRight className="pointer-events-none absolute top-1/2 right-1 h-4 w-4 -translate-y-1/2 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-neutral-600" />
    </div>
  );
}
