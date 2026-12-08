import raw from "../data/researchers.json";
import { STAGES, type AffiliationType, type FirmStage, type Researcher, type SignalType } from "./types";

/**
 * Reads src/data/researchers.json. Accepts either a plain array of researchers (a real export) or
 * the mock file's { as_of, rebase_dates, researchers } wrapper. With rebase_dates, every date is
 * shifted by (today - as_of) so the demo feed always looks live; a plain array is used as-is.
 * Rows are checked and given safe defaults, so a larger file with the same schema just works.
 */
type RawFile = unknown[] | { as_of?: string; rebase_dates?: boolean; researchers?: unknown[] };

const AFF_TYPES: AffiliationType[] = ["university", "private_lab", "big_tech_lab"];
const FIRM_STAGES: FirmStage[] = ["angel", "pre_seed", "seed", "series_a", "growth"];
const SIGNAL_TYPES: SignalType[] = ["investor_connection", "title_change", "left_institution", "joined_accelerator", "coauthor_moved", "new_paper", "github_org", "grant"];

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export function normalise(rows: unknown[], shiftMs = 0): Researcher[] {
  const date = (v: unknown) => {
    const t = Date.parse(str(v));
    return Number.isNaN(t) ? new Date(0).toISOString() : new Date(t + shiftMs).toISOString();
  };
  return rows.flatMap((row, i): Researcher[] => {
    const r = obj(row);
    const name = str(r.name).trim();
    if (!name) return [];
    const aff = obj(r.affiliation);
    const m = obj(r.metrics);
    const affType = str(aff.type) as AffiliationType;
    return [
      {
        id: str(r.id, `researcher-${i}`),
        name,
        avatar_url: typeof r.avatar_url === "string" && r.avatar_url ? r.avatar_url : null,
        title: str(r.title),
        affiliation: { name: str(aff.name), type: AFF_TYPES.includes(affType) ? affType : "university" },
        country: str(r.country),
        nexus_reason: str(r.nexus_reason),
        fields: arr(r.fields).filter((f): f is string => typeof f === "string"),
        research_summary: str(r.research_summary),
        metrics: { h_index: num(m.h_index), citations: num(m.citations), citation_velocity_12m: num(m.citation_velocity_12m), works_count: num(m.works_count) },
        top_papers: arr(r.top_papers)
          .slice(0, 3)
          .map((p) => {
            const o = obj(p);
            return { title: str(o.title), year: num(o.year), venue: str(o.venue), citations: num(o.citations), url: str(o.url) };
          })
          .filter((p) => p.title),
        coauthor_ids: arr(r.coauthor_ids).filter((c): c is string => typeof c === "string"),
        linkedin_url: typeof r.linkedin_url === "string" && r.linkedin_url ? r.linkedin_url : null,
        x_url: typeof r.x_url === "string" && r.x_url ? r.x_url : null,
        investor_connections: arr(r.investor_connections).flatMap((c) => {
          const o = obj(c);
          const stage = str(o.firm_stage) as FirmStage;
          if (!str(o.investor_name) && !str(o.firm)) return [];
          return [{ investor_name: str(o.investor_name), firm: str(o.firm), firm_stage: FIRM_STAGES.includes(stage) ? stage : "seed", platform: str(o.platform) === "x" ? "x" : "linkedin", date: date(o.date) }];
        }),
        signals: arr(r.signals)
          .flatMap((s) => {
            const o = obj(s);
            const type = str(o.type) as SignalType;
            return SIGNAL_TYPES.includes(type) ? [{ type, date: date(o.date), detail: str(o.detail) }] : [];
          })
          .sort((a, b) => b.date.localeCompare(a.date)),
        last_checked_at: date(r.last_checked_at),
        added_at: r.added_at ? date(r.added_at) : undefined,
      },
    ];
  });
}

export function loadResearchers(file: RawFile = raw as RawFile, now = Date.now()): Researcher[] {
  if (Array.isArray(file)) return normalise(file);
  const asOf = Date.parse(str(file.as_of));
  const shift = file.rebase_dates && !Number.isNaN(asOf) ? now - asOf : 0;
  return normalise(arr(file.researchers), shift);
}

export const RESEARCHERS: Researcher[] = loadResearchers();
export const BY_ID = new Map(RESEARCHERS.map((r) => [r.id, r]));
export { STAGES };
