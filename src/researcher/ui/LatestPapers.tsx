import { ExternalLink } from "lucide-react";
import { useLatestPapers } from "../openalex";

const when = (date: string | null) => (date ? new Date(date).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : null);

/** Their newest papers, loaded live from OpenAlex: the clearest view of what they're working on now. */
export function LatestPapers({ authorId, openalexUrl }: { authorId: string; openalexUrl: string | null }) {
  const state = useLatestPapers(authorId);

  if (state.status === "loading")
    return (
      <ul className="space-y-3" aria-busy="true" aria-label="Loading latest papers">
        {[0, 1, 2].map((i) => (
          <li key={i} className="animate-pulse space-y-1.5">
            <span className="block h-3.5 w-11/12 rounded bg-gray-100 dark:bg-neutral-800" />
            <span className="block h-3 w-1/3 rounded bg-gray-100 dark:bg-neutral-800" />
          </li>
        ))}
      </ul>
    );

  if (state.status === "error" || !state.papers.length)
    return (
      <p className="text-sm text-gray-500 dark:text-neutral-400">
        {state.status === "error" ? "Couldn't load their latest papers right now." : "No papers found."}
        {openalexUrl && (
          <>
            {" "}
            <a href={openalexUrl} target="_blank" rel="noreferrer" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              See them on OpenAlex
            </a>
          </>
        )}
      </p>
    );

  return (
    <>
      <ol className="space-y-1">
        {state.papers.map((p) => (
          <li key={p.id}>
            <a href={p.url} target="_blank" rel="noreferrer" className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-gray-50 dark:hover:bg-neutral-900">
              <span className="min-w-0 flex-1">
                <span className="block text-sm leading-snug font-medium text-gray-900 group-hover:underline dark:text-neutral-100">{p.title}</span>
                <span className="mt-0.5 block text-xs text-gray-500 dark:text-neutral-400">
                  {[when(p.date), p.venue, p.citations ? `${p.citations.toLocaleString("en-US")} ${p.citations === 1 ? "citation" : "citations"}` : null].filter(Boolean).join(" · ")}
                </span>
              </span>
              <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-gray-300 group-hover:text-gray-500 dark:text-neutral-600" />
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-gray-400">Live from OpenAlex, newest first.</p>
    </>
  );
}
