import { FIRM_STAGE_LABEL, type FirmStage, type Researcher, type ResearchSignal } from "./types";

/**
 * Heat score, 0 to 100, from recent signals. Full weight for 14 days, then fading linearly to
 * nothing at day 30. Pure functions only, so the hover breakdown always matches the number.
 */
const DAY = 86_400_000;
export const FULL_WEIGHT_DAYS = 14;
export const ZERO_AT_DAYS = 30;

export const CONNECTION_WEIGHT: Record<FirmStage, number> = { angel: 10, pre_seed: 10, seed: 7, series_a: 4, growth: 2 };
export const SIGNAL_WEIGHT = {
  title_change_stealth: 15,
  left_institution: 12,
  joined_accelerator: 20,
  coauthor_moved: 6,
  new_paper: 1,
} as const;

export type Band = "Hot" | "Warm" | "Cool";
export const bandOf = (score: number): Band => (score >= 60 ? "Hot" : score >= 30 ? "Warm" : "Cool");

/** 1 for the first 14 days, then down to 0 at day 30. */
export function decay(ageDays: number): number {
  if (ageDays < 0) return 1;
  if (ageDays <= FULL_WEIGHT_DAYS) return 1;
  if (ageDays >= ZERO_AT_DAYS) return 0;
  return (ZERO_AT_DAYS - ageDays) / (ZERO_AT_DAYS - FULL_WEIGHT_DAYS);
}

/** A headline change counts only when it says they're building something. */
export const isStealthTitle = (s: ResearchSignal) => s.type === "title_change" && /stealth|building something|new venture|founder|co-founder/i.test(s.detail);

export interface HeatPart {
  label: string;
  date: string;
  base: number;
  factor: number;
  points: number;
}

export interface Heat {
  score: number;
  band: Band;
  parts: HeatPart[];
  /** Sum before the 100 cap, to explain a capped score. */
  raw: number;
}

export function heatOf(r: Researcher, now = Date.now()): Heat {
  const parts: HeatPart[] = [];
  const push = (label: string, date: string, base: number) => {
    const factor = decay((now - Date.parse(date)) / DAY);
    if (base > 0 && factor > 0) parts.push({ label, date, base, factor, points: base * factor });
  };
  // Investor connections are scored from investor_connections (they carry the firm stage).
  for (const c of r.investor_connections) push(`${FIRM_STAGE_LABEL[c.firm_stage]} investor: ${c.firm_stage === "angel" ? c.investor_name : c.firm}`, c.date, CONNECTION_WEIGHT[c.firm_stage]);
  for (const s of r.signals) {
    if (s.type === "title_change" && isStealthTitle(s)) push("Headline: building something new", s.date, SIGNAL_WEIGHT.title_change_stealth);
    else if (s.type === "left_institution") push("Left their institution", s.date, SIGNAL_WEIGHT.left_institution);
    else if (s.type === "joined_accelerator") push("Joined an accelerator", s.date, SIGNAL_WEIGHT.joined_accelerator);
    else if (s.type === "coauthor_moved") push("A co-author moved", s.date, SIGNAL_WEIGHT.coauthor_moved);
    else if (s.type === "new_paper") push("New paper", s.date, SIGNAL_WEIGHT.new_paper);
  }
  parts.sort((a, b) => b.points - a.points);
  const raw = parts.reduce((n, p) => n + p.points, 0);
  const score = Math.min(100, Math.round(raw));
  return { score, band: bandOf(score), parts, raw };
}

export type HeatMap = Map<string, Heat>;
export const heatMap = (rs: Researcher[], now = Date.now()): HeatMap => new Map(rs.map((r) => [r.id, heatOf(r, now)]));

/**
 * Team forming: this researcher and at least one co-author in the dataset are both Warm or Hot
 * (heat only counts the last 30 days, so they heated up in the same window). Returns those co-authors.
 */
export function teamFormingWith(r: Researcher, heats: HeatMap, byId: Map<string, Researcher>): Researcher[] {
  const mine = heats.get(r.id);
  if (!mine || mine.band === "Cool") return [];
  return r.coauthor_ids.flatMap((id) => {
    const co = byId.get(id);
    const h = heats.get(id);
    return co && h && h.band !== "Cool" ? [co] : [];
  });
}

const within = (date: string, days: number, now: number) => now - Date.parse(date) <= days * DAY;
const SHORT_AFF = (name: string) =>
  ({
    "National University of Singapore": "NUS",
    "Nanyang Technological University": "NTU",
    "A*STAR Institute for Infocomm Research": "A*STAR",
    "University of Melbourne": "U Melbourne",
    "Australian National University": "ANU",
    "University of Sydney": "U Sydney",
    "UNSW Sydney": "UNSW",
  })[name] ?? name;
export const shortAffiliation = SHORT_AFF;

function monthOf(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { month: "short" });
}

/** "Why now" in plain English, from the strongest recent signals. */
export function whyNow(r: Researcher, now = Date.now()): string {
  const bits: string[] = [];
  const accel = r.signals.find((s) => s.type === "joined_accelerator" && within(s.date, 30, now));
  if (accel) bits.push(`${accel.detail.replace(/^Joined/, "Joined")}.`);
  const stealth = r.signals.find((s) => isStealthTitle(s) && within(s.date, 30, now));
  if (stealth) bits.push(`Headline now says "${stealth.detail.match(/"([^"]+)"/)?.[1] ?? "building something new"}".`);
  const week = r.investor_connections.filter((c) => within(c.date, 7, now));
  const month = r.investor_connections.filter((c) => within(c.date, 30, now));
  if (month.length) {
    const named = [...new Set(month.filter((c) => c.firm_stage !== "angel").map((c) => c.firm))].slice(0, 2);
    const angels = month.filter((c) => c.firm_stage === "angel").length;
    const who = named.length ? `, incl. ${named.join(" and ")}` : angels ? ", incl. angels" : "";
    const when = week.length === month.length ? "this week" : week.length ? `this month (${week.length} this week)` : "this month";
    bits.push(`Connected with ${month.length} ${month.length === 1 ? "investor" : "investors"} ${when}${who}.`);
  }
  const left = r.signals.find((s) => s.type === "left_institution" && within(s.date, 60, now));
  if (left) bits.push(`${left.detail.replace(/ \(.*\)$/, "")} in ${monthOf(left.date)}.`);
  const moved = r.signals.find((s) => s.type === "coauthor_moved" && within(s.date, 30, now));
  if (moved && bits.length < 3) bits.push(`${moved.detail}.`);
  const paper = r.signals.find((s) => s.type === "new_paper" && within(s.date, 30, now));
  if (paper && bits.length < 2) bits.push(`${paper.detail.replace(/ on arXiv$/, "")}.`);
  if (!bits.length) {
    const latest = r.top_papers[0];
    return latest ? `No recent moves. Latest work: "${latest.title}" (${latest.venue} ${latest.year}).` : "No recent moves.";
  }
  return bits.slice(0, 3).join(" ");
}

/** One opening line for outreach, grounded in their most recent paper. */
export function outreachHook(r: Researcher): string {
  const first = r.name.split(" ")[0];
  const p = [...r.top_papers].sort((a, b) => b.year - a.year)[0];
  if (!p) return `Hi ${first}, I've been following your work on ${r.fields[0] ?? "your research"} and would love to hear what you're thinking about next.`;
  return `Hi ${first}, I enjoyed "${p.title}" (${p.venue} ${p.year}). I'm curious whether you see a path to taking ${r.fields[0]?.toLowerCase() ?? "this"} out of the lab, and would love to swap notes over coffee.`;
}
