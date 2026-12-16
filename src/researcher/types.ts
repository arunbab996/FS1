/** One row of src/data/researchers.csv. Blank cells become null or an empty list. */
/** ISO 3166-1 alpha-2 code, e.g. "SG". Any country works; the list grows with the data. */
export type Country = string;
export type Tier = "A" | "B" | "I" | "G" | "L";
export type Seniority = "early" | "mid" | "senior";

export interface Researcher {
  author_id: string;
  country: Country;
  lane: string;
  tier: Tier;
  /** Position within country + lane only. Never show it without the lane and country. */
  rank: number;
  name: string;
  openalex_url: string | null;
  orcid: string | null;
  seniority: Seniority | null;
  lab: string | null;
  current_country: string | null;
  last_known_institutions: string[];
  local_institutions: string[];
  context_tags: string[];
  startups: string[];
  big_cos: string[];
  local_papers: number | null;
  local_llm_papers: number | null;
  local_top_venue_papers: number | null;
  first_or_last_author: number | null;
  h_index: number | null;
  cited_by_count: number | null;
  citations_last_year: number | null;
  works_count: number | null;
  first_pub_year_seen: number | null;
  top_topics: string[];
  check_profile: boolean;
  possible_duplicate: boolean;
  linkedin_url: string | null;
  x_handle: string | null;
  /** Optional column, not in the current export. Shown as a link when present. */
  github_url: string | null;
  match_confidence: string | null;
  notes: string | null;
  /** Where a researcher outside the ranked list came from: Evertrace, or added by hand. */
  source?: "evertrace" | "manual";
  /** When someone hit Track on them (ISO date). */
  tracked_at?: string;
  /** When they joined the watchlist, and when anything on their profile last changed (ISO dates). */
  added_on?: string;
  updated_on?: string;
}

export const TIERS: Tier[] = ["A", "B", "I", "G", "L"];

export const TIER_LABEL: Record<Tier, string> = {
  A: "Top builders",
  B: "Builders",
  I: "Industry labs",
  G: "Gov labs",
  L: "Lab leads",
};

let names: Intl.DisplayNames | null = null;
try {
  names = new Intl.DisplayNames(["en"], { type: "region" });
} catch {
  names = null;
}
/** "SG" → "Singapore". Falls back to the code itself. */
export const countryLabel = (code: string) => {
  try {
    return (/^[A-Z]{2}$/.test(code) && names?.of(code)) || code;
  } catch {
    return code;
  }
};
/** "SG" → 🇸🇬 */
export const countryFlag = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "";
