import { COUNTRY_LABEL, TIER_LABEL, TIERS, type Country, type Researcher, type Tier } from "./types";

export type QuickView = "startup" | "rising" | "llm" | "industry";
export type SortKey = "rank" | "cites" | "h";

export const QUICK_VIEWS: { id: QuickView; label: string; test: (r: Researcher) => boolean; empty: string }[] = [
  { id: "startup", label: "Startup on papers", test: (r) => r.startups.length > 0, empty: "No one here has a startup on their recent papers." },
  { id: "rising", label: "Rising", test: (r) => r.context_tags.includes("rising"), empty: "No rising researchers in this view." },
  { id: "llm", label: "LLM focus", test: (r) => r.context_tags.includes("llm_focus"), empty: "No LLM-focused researchers in this view." },
  {
    id: "industry",
    label: "Moved to industry",
    test: (r) => r.context_tags.includes("joined_big_co") || r.context_tags.includes("academia_to_industry"),
    empty: "No one in this view has moved to industry.",
  },
];

export interface ViewState {
  country: Country | null;
  tier: Tier | null;
  q: string;
  quick: QuickView | null;
  showFlagged: boolean;
}

export const isFlagged = (r: Researcher) => r.check_profile || r.possible_duplicate;
export const isMatched = (r: Researcher) => !!(r.linkedin_url || r.x_handle);
export const rankLabel = (r: Researcher) => `#${r.rank} · ${TIER_LABEL[r.tier]} · ${r.country}`;
export const institutionOf = (r: Researcher) => r.lab ?? r.local_institutions[0] ?? r.last_known_institutions[0] ?? null;
export const countryName = (c: Country) => COUNTRY_LABEL[c];

/** Does a row pass every filter except the ones named in `skip`? Used for live counts. */
export function passes(r: Researcher, v: ViewState, skip: ("country" | "tier" | "quick")[] = []): boolean {
  if (!v.showFlagged && isFlagged(r)) return false;
  if (!skip.includes("country") && v.country && r.country !== v.country) return false;
  if (!skip.includes("tier") && v.tier && r.tier !== v.tier) return false;
  if (!skip.includes("quick") && v.quick && !QUICK_VIEWS.find((q) => q.id === v.quick)!.test(r)) return false;
  const q = v.q.trim().toLowerCase();
  if (q) {
    const hay = [r.name, r.lab ?? "", ...r.local_institutions, ...r.last_known_institutions, ...r.top_topics].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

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
