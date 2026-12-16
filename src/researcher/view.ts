import { countryLabel, TIER_LABEL, TIERS, type Country, type Researcher, type Seniority, type Tier } from "./types";

export type SortKey = "rank" | "cites" | "h" | "added" | "updated";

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
/** Every number on the profile can be filtered with a min and/or max. */
export type MetricKey =
  | "local_papers"
  | "local_llm_papers"
  | "local_top_venue_papers"
  | "first_or_last_author"
  | "h_index"
  | "cited_by_count"
  | "citations_last_year"
  | "first_pub_year_seen";

export const METRICS: { key: MetricKey; label: string; year?: boolean }[] = [
  { key: "local_papers", label: "Local papers" },
  { key: "local_llm_papers", label: "LLM papers" },
  { key: "local_top_venue_papers", label: "Top-venue papers" },
  { key: "first_or_last_author", label: "Led or supervised" },
  { key: "h_index", label: "h-index" },
  { key: "cited_by_count", label: "Total citations" },
  { key: "citations_last_year", label: "Citations last year" },
  { key: "first_pub_year_seen", label: "Publishing since", year: true },
];

export type RangeOp = "gte" | "lte" | "eq" | "between";
export const RANGE_OPS: { op: RangeOp; symbol: string; label: string }[] = [
  { op: "gte", symbol: "≥", label: "At least" },
  { op: "lte", symbol: "≤", label: "At most" },
  { op: "eq", symbol: "=", label: "Exactly" },
  { op: "between", symbol: "↔", label: "Between" },
];

/** One condition on a number: a comparison and one value, or two for "between". */
export interface Range {
  op: RangeOp;
  a: number | null;
  b: number | null;
}

/** The lower and upper bound a condition implies (null = open). */
export function boundsOf(r: Range): { min: number | null; max: number | null } {
  if (r.a === null) return { min: null, max: null };
  if (r.op === "gte") return { min: r.a, max: null };
  if (r.op === "lte") return { min: null, max: r.a };
  if (r.op === "eq") return { min: r.a, max: r.a };
  if (r.b === null) return { min: r.a, max: null };
  return { min: Math.min(r.a, r.b), max: Math.max(r.a, r.b) };
}

export interface Filters {
  country: Country | null;
  q: string;
  tiers: Tier[];
  signals: Signal[];
  seniority: Seniority[];
  institutions: string[];
  /** Keywords; a researcher matches if any of their topics contains any keyword. */
  topics: string[];
  metrics: Partial<Record<MetricKey, Range>>;
}

export const NO_FILTERS: Filters = { country: null, q: "", tiers: [], signals: [], seniority: [], institutions: [], topics: [], metrics: {} };

/** Panel filters cleared, country and search kept. */
export const clearPanel = (f: Filters): Filters => ({ ...NO_FILTERS, country: f.country, q: f.q });

const activeRanges = (f: Filters) => Object.entries(f.metrics).filter(([, r]) => r && r.a !== null) as [MetricKey, Range][];

type Group = "country" | "tiers" | "signals" | "seniority" | "institutions" | "topics" | "metrics";

export const isMatched = (r: Researcher) => !!(r.linkedin_url || r.x_handle);
export const rankLabel = (r: Researcher) =>
  r.source === "manual"
    ? `Added by hand · ${r.country}`
    : r.source === "evertrace"
      ? `From Evertrace · ${TIER_LABEL[r.tier]} · ${r.country}`
      : `#${r.rank} · ${TIER_LABEL[r.tier]} · ${r.country}`;
/** Short source/lane label for lists: "#12 Top builders", "Evertrace", "Added by hand". */
export const laneShort = (r: Researcher) => (r.source === "manual" ? "Added by hand" : r.source === "evertrace" ? "From Evertrace" : `#${r.rank} ${TIER_LABEL[r.tier]}`);
export const institutionOf = (r: Researcher) => r.lab ?? r.local_institutions[0] ?? r.last_known_institutions[0] ?? null;
export const countryName = (c: Country) => countryLabel(c);
/** Institutions that tie someone to our markets: their lab plus local institutions. */
export const institutionsOf = (r: Researcher) => [...new Set([...(r.lab ? [r.lab] : []), ...r.local_institutions])];

/**
 * Does a row pass every filter, except the group named in `skip`? Skipping one group is how
 * each option shows a live count. Lanes, seniority, institutions and topics match any selected.
 */
/**
 * OpenAlex has no LLM topic: LLM papers get filed under "Topic Modeling" and other NLP topics.
 * Researchers the pipeline marks as LLM-focused get this label so "LLM" works as a topic keyword.
 */
export const LLM_TOPIC = "Large language models (LLMs)";
export const topicTermsOf = (r: Researcher): string[] =>
  r.context_tags.includes("llm_focus") ? [...r.top_topics, LLM_TOPIC] : r.top_topics;

export function passes(r: Researcher, f: Filters, skip?: Group): boolean {
  if (skip !== "country" && f.country && r.country !== f.country) return false;
  if (skip !== "tiers" && f.tiers.length && !f.tiers.includes(r.tier)) return false;
  if (skip !== "seniority" && f.seniority.length && !(r.seniority && f.seniority.includes(r.seniority))) return false;
  if (skip !== "signals" && f.signals.some((s) => !SIGNALS.find((x) => x.id === s)!.test(r))) return false;
  if (skip !== "institutions" && f.institutions.length && !institutionsOf(r).some((i) => f.institutions.includes(i))) return false;
  if (skip !== "topics" && f.topics.length) {
    const ts = topicTermsOf(r).map((t) => t.toLowerCase());
    if (!f.topics.some((k) => ts.some((t) => t.includes(k.toLowerCase())))) return false;
  }
  if (skip !== "metrics")
    for (const [key, range] of activeRanges(f)) {
      const v = r[key];
      const { min, max } = boundsOf(range);
      if (v === null) return false;
      if (min !== null && v < min) return false;
      if (max !== null && v > max) return false;
    }
  const q = f.q.trim().toLowerCase();
  if (q) {
    const hay = [r.name, r.lab ?? "", ...r.local_institutions, ...r.last_known_institutions, ...topicTermsOf(r)].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

/** Number of filters set inside the Filters panel (not country or search). */
export const panelCount = (f: Filters) =>
  f.tiers.length + f.signals.length + f.seniority.length + f.institutions.length + f.topics.length + activeRanges(f).length;

/** "h-index ≥ 20", "Publishing since 2012–2018" for a chip. */
export function rangeLabel(m: (typeof METRICS)[number], r: Range) {
  const fmt = (n: number) => (m.year ? String(n) : n.toLocaleString("en-US"));
  const { min, max } = boundsOf(r);
  if (min !== null && max !== null) return min === max ? `${m.label} = ${fmt(min)}` : `${m.label} ${fmt(min)}–${fmt(max)}`;
  return min !== null ? `${m.label} ≥ ${fmt(min)}` : `${m.label} ≤ ${fmt(max!)}`;
}

export const metricRanges = activeRanges;

export function sortRows(rows: Researcher[], key: SortKey): Researcher[] {
  const by = (n: number | null) => n ?? -1;
  return [...rows].sort((a, b) => {
    if (key === "cites") return by(b.citations_last_year) - by(a.citations_last_year) || a.rank - b.rank;
    if (key === "h") return by(b.h_index) - by(a.h_index) || a.rank - b.rank;
    if (key === "added") return (b.added_on ?? "").localeCompare(a.added_on ?? "") || a.rank - b.rank;
    if (key === "updated") return (b.updated_on ?? "").localeCompare(a.updated_on ?? "") || a.rank - b.rank;
    // Newly tracked researchers (not ranked yet) first, newest first.
    if (a.source || b.source) return a.source && b.source ? (b.tracked_at ?? "").localeCompare(a.tracked_at ?? "") : a.source ? -1 : 1;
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
export const ROW_GRID = "grid grid-cols-[minmax(0,1.25fr)_minmax(0,1.4fr)_minmax(0,1.15fr)_52px_76px_64px_70px] items-center gap-4";

/** "Dec 2", or "Dec 2, 2025" outside this year. */
export function shortDate(iso: string | undefined) {
  if (!iso) return "–";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}
/** "Today", "3d ago", "5w ago", else a date. */
export function relDate(iso: string | undefined) {
  if (!iso) return "–";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 35) return `${Math.round(days / 7)}w ago`;
  return shortDate(iso);
}
