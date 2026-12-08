import { COUNTRY_LABEL, TIER_LABEL, TIERS, type Country, type Researcher, type Seniority, type Tier } from "./types";

export type SortKey = "rank" | "cites" | "h";

/**
 * The one paper-derived signal we filter on: a small or unknown company on their recent papers.
 * (The pipeline's context_tags are keyword guesses and are deliberately not used as filters.)
 */
export type Signal = "startup";

export const SIGNALS: { id: Signal; label: string; test: (r: Researcher) => boolean }[] = [
  { id: "startup", label: "Startup on papers", test: (r) => r.startups.length > 0 },
];

export const SENIORITIES: Seniority[] = ["early", "mid", "senior"];
export const SENIORITY_LABEL: Record<Seniority, string> = { early: "Early career", mid: "Mid career", senior: "Senior" };
export const H_STEPS = [0, 10, 20, 40, 60];
export const CITE_STEPS = [0, 100, 500, 1000, 5000];

export interface Filters {
  country: Country | null;
  q: string;
  tiers: Tier[];
  signals: Signal[];
  seniority: Seniority[];
  institution: string | null;
  minH: number;
  minCites: number;
  showFlagged: boolean;
}

export const NO_FILTERS: Filters = { country: null, q: "", tiers: [], signals: [], seniority: [], institution: null, minH: 0, minCites: 0, showFlagged: false };

type Group = "country" | "tiers" | "signals" | "seniority" | "institution" | "minH" | "minCites";

export const isFlagged = (r: Researcher) => r.check_profile || r.possible_duplicate;
export const isMatched = (r: Researcher) => !!(r.linkedin_url || r.x_handle);
export const rankLabel = (r: Researcher) => `#${r.rank} · ${TIER_LABEL[r.tier]} · ${r.country}`;
export const institutionOf = (r: Researcher) => r.lab ?? r.local_institutions[0] ?? r.last_known_institutions[0] ?? null;
export const countryName = (c: Country) => COUNTRY_LABEL[c];
/** Institutions that tie someone to our markets: their lab plus local institutions. */
export const institutionsOf = (r: Researcher) => [...new Set([...(r.lab ? [r.lab] : []), ...r.local_institutions])];

/**
 * Does a row pass every filter, except the group named in `skip`? Skipping one group is how
 * each option shows a live count. Lanes and seniority match any selected.
 */
export function passes(r: Researcher, f: Filters, skip?: Group): boolean {
  if (!f.showFlagged && isFlagged(r)) return false;
  if (skip !== "country" && f.country && r.country !== f.country) return false;
  if (skip !== "tiers" && f.tiers.length && !f.tiers.includes(r.tier)) return false;
  if (skip !== "seniority" && f.seniority.length && !(r.seniority && f.seniority.includes(r.seniority))) return false;
  if (skip !== "signals" && f.signals.some((s) => !SIGNALS.find((x) => x.id === s)!.test(r))) return false;
  if (skip !== "institution" && f.institution && !institutionsOf(r).includes(f.institution)) return false;
  if (skip !== "minH" && f.minH && (r.h_index ?? 0) < f.minH) return false;
  if (skip !== "minCites" && f.minCites && (r.citations_last_year ?? 0) < f.minCites) return false;
  const q = f.q.trim().toLowerCase();
  if (q) {
    const hay = [r.name, r.lab ?? "", ...r.local_institutions, ...r.last_known_institutions, ...r.top_topics].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

/** Number of filters set inside the Filters panel (not country or search). */
export const panelCount = (f: Filters) =>
  f.tiers.length + f.signals.length + f.seniority.length + (f.institution ? 1 : 0) + (f.minH ? 1 : 0) + (f.minCites ? 1 : 0) + (f.showFlagged ? 1 : 0);

export function sortRows(rows: Researcher[], key: SortKey): Researcher[] {
  const by = (n: number | null) => n ?? -1;
  return [...rows].sort((a, b) => {
    if (key === "cites") return by(b.citations_last_year) - by(a.citations_last_year) || a.rank - b.rank;
    if (key === "h") return by(b.h_index) - by(a.h_index) || a.rank - b.rank;
    // Rank is only meaningful within a lane and country, so group by lane, then rank, then country.
    return TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.rank - b.rank || a.country.localeCompare(b.country);
  });
}

export const compact = (n: number | null) => {
  if (n === null) return "–";
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")}k`;
};

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const xUrl = (handle: string) => (/^https?:\/\//.test(handle) ? handle : `https://x.com/${handle.replace(/^@/, "")}`);

/** Column layout shared by the list header and rows. */
export const ROW_GRID = "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.3fr)_56px_80px] items-center gap-5";
