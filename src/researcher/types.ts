/** One row of src/data/researchers.csv. Blank cells become null or an empty list. */
export type Country = "SG" | "AU";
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
  /** Set for researchers that came from Evertrace and were tracked into the database. */
  source?: "evertrace";
  /** When someone hit Track on them (ISO date). */
  tracked_at?: string;
}

export const TIERS: Tier[] = ["A", "B", "I", "G", "L"];

export const TIER_LABEL: Record<Tier, string> = {
  A: "Top builders",
  B: "Builders",
  I: "Industry labs",
  G: "Gov labs",
  L: "Lab leads",
};

export const COUNTRY_LABEL: Record<Country, string> = { SG: "Singapore", AU: "Australia" };
