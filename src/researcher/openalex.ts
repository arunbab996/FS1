import { useEffect, useState } from "react";

/** A recent paper, as fetched live from OpenAlex. */
export interface LatestPaper {
  id: string;
  title: string;
  date: string | null;
  venue: string | null;
  url: string;
  citations: number;
}

interface OAWork {
  id: string;
  display_name?: string | null;
  publication_date?: string | null;
  doi?: string | null;
  cited_by_count?: number;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
}

const SHOW = 5;
const cache = new Map<string, Promise<LatestPaper[]>>();

/** OpenAlex titles sometimes carry markup like <i> or <sub>. */
const plain = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/**
 * Their newest papers, straight from OpenAlex's public API (no key needed, browser requests allowed).
 * Fetches a few extra so a preprint and its published version only show once.
 */
export function fetchLatestPapers(authorId: string): Promise<LatestPaper[]> {
  const hit = cache.get(authorId);
  if (hit) return hit;
  const params = new URLSearchParams({
    filter: `author.id:${authorId},is_paratext:false`,
    sort: "publication_date:desc",
    "per-page": "12",
    select: "id,display_name,publication_date,doi,cited_by_count,primary_location",
  });
  const p = fetch(`https://api.openalex.org/works?${params}`)
    .then((res) => {
      if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
      return res.json() as Promise<{ results?: OAWork[] }>;
    })
    .then((data) => {
      const seen = new Set<string>();
      const out: LatestPaper[] = [];
      for (const w of data.results ?? []) {
        const title = plain(w.display_name ?? "");
        const key = title.toLowerCase();
        if (!title || seen.has(key)) continue;
        seen.add(key);
        out.push({
          id: w.id,
          title,
          date: w.publication_date ?? null,
          venue: w.primary_location?.source?.display_name ?? null,
          url: w.doi ?? w.primary_location?.landing_page_url ?? w.id,
          citations: w.cited_by_count ?? 0,
        });
        if (out.length === SHOW) break;
      }
      return out;
    });
  // Don't cache failures, so reopening the profile retries.
  p.catch(() => cache.delete(authorId));
  cache.set(authorId, p);
  return p;
}

export type LatestState = { status: "loading" } | { status: "ready"; papers: LatestPaper[] } | { status: "error" };

export function useLatestPapers(authorId: string): LatestState {
  const [state, setState] = useState<{ id: string; value: LatestState }>({ id: authorId, value: { status: "loading" } });
  useEffect(() => {
    let live = true;
    fetchLatestPapers(authorId).then(
      (papers) => live && setState({ id: authorId, value: { status: "ready", papers } }),
      () => live && setState({ id: authorId, value: { status: "error" } }),
    );
    return () => {
      live = false;
    };
  }, [authorId]);
  return state.id === authorId ? state.value : { status: "loading" };
}
