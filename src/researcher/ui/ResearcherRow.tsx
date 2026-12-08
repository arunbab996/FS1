import type { Researcher } from "../types";
import { compact, institutionOf, isMatched, rankLabel } from "../view";
import { InitialsAvatar, SocialIcons, StartupChip, TopicChip } from "./bits";

/** One dense row. Columns line up with the header in ResearcherView. */
export function ResearcherRow({ r, onOpen, active }: { r: Researcher; onOpen: () => void; active: boolean }) {
  const inst = institutionOf(r);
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
      className={`grid cursor-pointer grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_76px_112px] items-center gap-4 border-b border-gray-100 px-4 py-2 outline-none last:border-b-0 hover:bg-gray-50 focus-visible:bg-gray-50 dark:border-neutral-800 dark:hover:bg-neutral-900/70 dark:focus-visible:bg-neutral-900 ${active ? "bg-gray-50 dark:bg-neutral-900" : ""}`}
    >
      {/* Person */}
      <div className="flex min-w-0 items-center gap-2.5">
        <InitialsAvatar r={r} />
        <div className="min-w-0">
          <p className="flex min-w-0 items-baseline gap-1.5">
            <span className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{r.name}</span>
            {r.seniority && <span className="shrink-0 text-[11px] text-gray-400 dark:text-neutral-500">{r.seniority}</span>}
          </p>
          <p className="truncate text-[11px] text-gray-500 tabular-nums dark:text-neutral-400">{rankLabel(r)}</p>
        </div>
      </div>

      {/* Institution */}
      <p className="truncate text-[13px] text-gray-700 dark:text-neutral-300" title={inst ?? undefined}>
        {inst ?? <span className="text-gray-400">–</span>}
      </p>

      {/* Topics + startup */}
      <div className="flex min-w-0 items-center gap-1 overflow-hidden">
        {r.startups[0] && <StartupChip name={r.startups[0]} />}
        {r.top_topics.slice(0, r.startups[0] ? 1 : 2).map((t) => (
          <TopicChip key={t} title={t} fit>
            {t}
          </TopicChip>
        ))}
      </div>

      {/* Citations last year */}
      <p className="text-right leading-tight">
        <span className="block text-sm font-medium text-gray-900 tabular-nums dark:text-neutral-100">{compact(r.citations_last_year)}</span>
        <span className="block text-[10px] text-gray-400">cites last yr</span>
      </p>

      {/* Tracking */}
      <div className="flex items-center justify-end gap-1">
        {isMatched(r) ? (
          <>
            <span className="mr-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Tracking
            </span>
            <SocialIcons r={r} />
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-neutral-500">
            <span className="h-1.5 w-1.5 rounded-full bg-gray-300 dark:bg-neutral-600" /> Not matched
          </span>
        )}
      </div>
    </div>
  );
}
