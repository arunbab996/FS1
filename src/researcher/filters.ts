import { ME } from "../trackingHub/data";
import type { AffiliationType, Researcher, Stage } from "./types";

const DAY = 86_400_000;

export interface Filters {
  q: string;
  country: string | null;
  instType: AffiliationType | null;
  field: string | null;
  stage: Stage | null;
  /** A teammate's name, "me" or "unclaimed". */
  owner: string | null;
  investorActive: boolean;
  /** Set from "Who's circling": researchers this firm connected with in the last 7 days. */
  firm: string | null;
}

export const NO_FILTERS: Filters = { q: "", country: null, instType: null, field: null, stage: null, owner: null, investorActive: false, firm: null };

export const hasInvestorActivity = (r: Researcher, now = Date.now()) => r.investor_connections.some((c) => now - Date.parse(c.date) <= 30 * DAY);

export const firmThisWeek = (r: Researcher, firm: string, now = Date.now()) =>
  r.investor_connections.some((c) => c.firm === firm && now - Date.parse(c.date) <= 7 * DAY);

export function matches(r: Researcher, f: Filters, ctx: { owner: string | null; stage: Stage }, now = Date.now()): boolean {
  if (f.q.trim()) {
    const q = f.q.trim().toLowerCase();
    const hay = [r.name, r.affiliation.name, ...r.fields].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (f.country && r.country !== f.country) return false;
  if (f.instType && r.affiliation.type !== f.instType) return false;
  if (f.field && !r.fields.includes(f.field)) return false;
  if (f.stage && ctx.stage !== f.stage) return false;
  if (f.owner) {
    if (f.owner === "unclaimed" ? ctx.owner !== null : f.owner === "me" ? ctx.owner !== ME : ctx.owner !== f.owner) return false;
  }
  if (f.investorActive && !hasInvestorActivity(r, now)) return false;
  if (f.firm && !firmThisWeek(r, f.firm, now)) return false;
  return true;
}

export const activeCount = (f: Filters) =>
  [f.q.trim(), f.country, f.instType, f.field, f.stage, f.owner, f.investorActive || null, f.firm].filter(Boolean).length;
