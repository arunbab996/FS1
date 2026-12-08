import { BookOpen, Fingerprint } from "lucide-react";
import { useState } from "react";
import { GithubIcon } from "../../components/icons/GithubIcon";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { institutionLogoUrl } from "../logos";
import type { Researcher } from "../types";
import { initialsOf, xUrl } from "../view";

const PALETTES: [string, string, string][] = [
  ["#60a5fa", "#a78bfa", "#f472b6"],
  ["#34d399", "#22d3ee", "#818cf8"],
  ["#fbbf24", "#fb7185", "#c084fc"],
  ["#38bdf8", "#34d399", "#a3e635"],
  ["#f472b6", "#fb923c", "#facc15"],
  ["#818cf8", "#38bdf8", "#2dd4bf"],
  ["#c084fc", "#f472b6", "#60a5fa"],
  ["#2dd4bf", "#60a5fa", "#a78bfa"],
];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Cartoon placeholder portrait (DiceBear "notionists"), the same for a person every time. */
const cartoonUrl = (seed: string) => `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}&scale=110&translateY=4`;

/**
 * Placeholder profile picture: a cartoon portrait on a slowly drifting gradient, unique per person.
 * Falls back to initials on the gradient if the portrait can't load.
 */
export function InitialsAvatar({ r, size = 32 }: { r: Pick<Researcher, "name" | "author_id">; size?: number }) {
  const [failed, setFailed] = useState(false);
  const h = hash(r.author_id);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const style = {
    width: size,
    height: size,
    fontSize: Math.max(10, size * 0.36),
    "--rs-a": a,
    "--rs-b": b,
    "--rs-c": c,
    animationDelay: `-${h % 10}s`,
  } as React.CSSProperties;
  return (
    <span style={style} className="rs-avatar relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]" aria-hidden>
      {failed ? <span className="relative z-10">{initialsOf(r.name)}</span> : <img src={cartoonUrl(r.author_id)} alt="" onError={() => setFailed(true)} className="relative z-10 h-full w-full object-cover" />}
    </span>
  );
}

/** Institution logo, or a lettered tile when we don't know their website. */
export function InstitutionLogo({ name, size = 20 }: { name: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = institutionLogoUrl(name);
  const style = { width: size, height: size };
  if (!url || failed)
    return (
      <span style={{ ...style, fontSize: size * 0.5 }} className="flex shrink-0 items-center justify-center rounded-md bg-gray-100 font-semibold text-gray-500 dark:bg-neutral-800 dark:text-neutral-400" aria-hidden>
        {name ? name.replace(/^The /, "").charAt(0) : "·"}
      </span>
    );
  return <img src={url} alt="" style={style} onError={() => setFailed(true)} className="shrink-0 rounded-md border border-gray-100 bg-white object-contain p-0.5 dark:border-neutral-700" />;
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
    r.github_url && { href: r.github_url, label: "GitHub", icon: <GithubIcon className="h-3.5 w-3.5" /> },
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
