/**
 * Look people up on OpenAlex for "Add researcher". Runs in the browser (OpenAlex allows it,
 * no key needed). Accepts a name, an OpenAlex author link/ID, or an ORCID link/ID.
 */
export interface AuthorHit {
  /** Short OpenAlex ID, e.g. "A5023888391". */
  id: string;
  name: string;
  institution: string | null;
  country: string | null;
  orcid: string | null;
  hIndex: number | null;
  citations: number | null;
  citationsLastYear: number | null;
  works: number | null;
  firstYear: number | null;
  topics: string[];
}

type OAAuthor = {
  id: string;
  display_name: string;
  orcid?: string | null;
  works_count?: number;
  cited_by_count?: number;
  summary_stats?: { h_index?: number };
  last_known_institutions?: { display_name?: string; country_code?: string }[];
  topics?: { display_name?: string }[];
  counts_by_year?: { year: number; works_count?: number; cited_by_count?: number }[];
};

const BASE = "https://api.openalex.org/authors";
const SELECT = "select=id,display_name,orcid,works_count,cited_by_count,summary_stats,last_known_institutions,topics,counts_by_year";

const ORCID = /(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i;
const OPENALEX = /\b(A\d{6,})\b/i;

function toHit(a: OAAuthor): AuthorHit {
  const inst = a.last_known_institutions?.[0];
  const years = a.counts_by_year ?? [];
  const lastYear = new Date().getFullYear() - 1;
  const published = years.filter((y) => (y.works_count ?? 0) > 0).map((y) => y.year);
  return {
    id: a.id.replace(/^https?:\/\/openalex\.org\//, ""),
    name: a.display_name,
    institution: inst?.display_name ?? null,
    country: inst?.country_code?.toUpperCase() ?? null,
    orcid: a.orcid ?? null,
    hIndex: a.summary_stats?.h_index ?? null,
    citations: a.cited_by_count ?? null,
    citationsLastYear: years.find((y) => y.year === lastYear)?.cited_by_count ?? null,
    works: a.works_count ?? null,
    // OpenAlex only reports recent years, so this is "publishing since at least".
    firstYear: published.length ? Math.min(...published) : null,
    topics: (a.topics ?? []).map((t) => t.display_name ?? "").filter(Boolean).slice(0, 5),
  };
}

/** Up to 6 matches, best first. Throws if OpenAlex can't be reached. */
export async function searchAuthors(input: string, signal?: AbortSignal): Promise<AuthorHit[]> {
  const q = input.trim();
  const orcid = q.match(ORCID)?.[1];
  const oa = !orcid ? q.match(OPENALEX)?.[1] : undefined;
  const url = orcid
    ? `${BASE}?filter=orcid:${orcid.toUpperCase()}&${SELECT}`
    : oa
      ? `${BASE}/${oa.toUpperCase()}?${SELECT}`
      : `${BASE}?search=${encodeURIComponent(q)}&per-page=6&${SELECT}`;
  const res = await fetch(url, { signal });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  const body = await res.json();
  const list: OAAuthor[] = Array.isArray(body?.results) ? body.results : body?.id ? [body] : [];
  return list.map(toHit);
}
