import { BookOpen, Fingerprint } from "lucide-react";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import type { Researcher } from "../types";
import { initialsOf, xUrl } from "../view";

const TONES = [
  "from-sky-100 to-sky-200 text-sky-700 dark:from-sky-500/20 dark:to-sky-500/30 dark:text-sky-200",
  "from-violet-100 to-violet-200 text-violet-700 dark:from-violet-500/20 dark:to-violet-500/30 dark:text-violet-200",
  "from-emerald-100 to-emerald-200 text-emerald-700 dark:from-emerald-500/20 dark:to-emerald-500/30 dark:text-emerald-200",
  "from-amber-100 to-amber-200 text-amber-700 dark:from-amber-500/20 dark:to-amber-500/30 dark:text-amber-200",
  "from-rose-100 to-rose-200 text-rose-700 dark:from-rose-500/20 dark:to-rose-500/30 dark:text-rose-200",
  "from-slate-100 to-slate-200 text-slate-700 dark:from-neutral-700 dark:to-neutral-800 dark:text-neutral-200",
];
const toneOf = (id: string) => TONES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];

export function InitialsAvatar({ r, size = 32 }: { r: Pick<Researcher, "name" | "author_id">; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold ${toneOf(r.author_id)}`}
      aria-hidden
    >
      {initialsOf(r.name)}
    </span>
  );
}

export function TopicChip({ children, title, fit }: { children: React.ReactNode; title?: string; fit?: boolean }) {
  return (
    <span title={title} className={`${fit ? "block min-w-0 shrink truncate" : "inline-flex shrink-0 items-center"} whitespace-nowrap rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300`}>
      {children}
    </span>
  );
}

/** OpenAlex, ORCID, LinkedIn, X as labelled icon buttons (drawer header). */
export function ProfileLinks({ r }: { r: Researcher }) {
  const links = [
    r.openalex_url && { href: r.openalex_url, label: "OpenAlex", icon: <BookOpen className="h-3.5 w-3.5" /> },
    r.orcid && { href: r.orcid, label: "ORCID", icon: <Fingerprint className="h-3.5 w-3.5" /> },
    r.linkedin_url && { href: r.linkedin_url, label: "LinkedIn", icon: <LinkedinIcon className="h-3.5 w-3.5" /> },
    r.x_handle && { href: xUrl(r.x_handle), label: "X", icon: <TwitterIcon className="h-3.5 w-3.5" /> },
  ].filter((l): l is { href: string; label: string; icon: React.ReactElement } => !!l);
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
        >
          {l.icon}
          {l.label}
        </a>
      ))}
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-neutral-800">
      <span className="h-8 w-8 rounded-full bg-gray-100 dark:bg-neutral-800" />
      <span className="h-3 w-40 rounded bg-gray-100 dark:bg-neutral-800" />
      <span className="h-3 w-32 rounded bg-gray-100 dark:bg-neutral-800" />
      <span className="h-3 flex-1 rounded bg-gray-100 dark:bg-neutral-800" />
      <span className="h-3 w-16 rounded bg-gray-100 dark:bg-neutral-800" />
    </div>
  );
}
