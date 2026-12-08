/** One researcher, exactly as stored in src/data/researchers.json. */
export type AffiliationType = "university" | "private_lab" | "big_tech_lab";
export type FirmStage = "angel" | "pre_seed" | "seed" | "series_a" | "growth";
export type SignalType =
  | "investor_connection"
  | "title_change"
  | "left_institution"
  | "joined_accelerator"
  | "coauthor_moved"
  | "new_paper"
  | "github_org"
  | "grant";

export interface Paper {
  title: string;
  year: number;
  venue: string;
  citations: number;
  url: string;
}

export interface InvestorConnection {
  investor_name: string;
  firm: string;
  firm_stage: FirmStage;
  platform: "linkedin" | "x";
  date: string;
}

export interface ResearchSignal {
  type: SignalType;
  date: string;
  detail: string;
}

export interface Researcher {
  id: string;
  name: string;
  avatar_url: string | null;
  /** Job title only ("Research Fellow"). Never a paper title, never the employer. */
  title: string;
  affiliation: { name: string; type: AffiliationType };
  country: string;
  nexus_reason: string;
  fields: string[];
  research_summary: string;
  metrics: { h_index: number; citations: number; citation_velocity_12m: number; works_count: number };
  top_papers: Paper[];
  coauthor_ids: string[];
  linkedin_url: string | null;
  x_url: string | null;
  investor_connections: InvestorConnection[];
  signals: ResearchSignal[];
  last_checked_at: string;
  /** Optional: when we started tracking them. Falls back to last_checked_at. */
  added_at?: string;
}

export const STAGES = ["Not contacted", "Reached out", "Met", "Nurturing", "Building", "Passed"] as const;
export type Stage = (typeof STAGES)[number];

export const AFFILIATION_LABEL: Record<AffiliationType, string> = {
  university: "University",
  private_lab: "Private AI lab",
  big_tech_lab: "Big tech lab",
};

export const FIRM_STAGE_LABEL: Record<FirmStage, string> = {
  angel: "Angel",
  pre_seed: "Pre-seed",
  seed: "Seed",
  series_a: "Series A",
  growth: "Growth",
};
