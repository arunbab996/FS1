import { getDb, getPerson } from "../associate/db/store";
import type { Person } from "../associate/types";
import { FIRMS, FOLLOW_EVENTS, INVESTORS, firmById, type Firm } from "./data";
import { NEWS, type NewsItem } from "./news";

/**
 * Radar: for every APAC round another fund leads, did we see the founder first, and if we missed
 * the deal, why? Three kinds of miss:
 *   - never saw them: the founder wasn't in FirstSignal (a coverage gap)
 *   - saw them, didn't act: we flagged them but nobody reached out (a speed or routing gap)
 *   - met them and lost: we reached out or met, and another fund won (a competitive gap)
 *
 * It also records when the winning fund first engaged, to compare with when we flagged them.
 * Meetings and the winning fund's first touch are demo data here; with live data they'd come from
 * the CRM and from follow and intro activity.
 */

export type MissKind = "never-saw" | "saw-no-action" | "met-lost";

export const MISS_META: Record<MissKind, { label: string; gap: string; tone: string; bar: string }> = {
  "never-saw": {
    label: "Never saw them",
    gap: "Coverage gap",
    tone: "bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200",
    bar: "bg-[#6a4ce2] dark:bg-[#9887ef]",
  },
  "saw-no-action": {
    label: "Saw them, didn't act",
    gap: "Speed or routing gap",
    tone: "bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200",
    bar: "bg-[#f47230] dark:bg-[#e76624]",
  },
  "met-lost": {
    label: "Met them and lost",
    gap: "Competitive gap",
    tone: "bg-pink-50 text-pink-800 dark:bg-pink-500/15 dark:text-pink-200",
    bar: "bg-[#c2185b]",
  },
};

export interface RadarRow {
  deal: NewsItem;
  firm: Firm;
  founder?: Person;
  miss: MissKind;
  /** Days before the round that FirstSignal flagged the founder. */
  weFlaggedDaysBefore?: number;
  /** Days before the round the winning fund first engaged, and how. */
  firmEngagedDaysBefore?: number;
  firmEngagedHow?: string;
  /** Set for "met and lost": when we met them. */
  metOn?: string;
  country: string;
  sector: string;
  /** The founder's name when they aren't a FirstSignal profile we can open (older sample rows). */
  founderName?: string;
}

const DAY = 86_400_000;

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Demo-only facts that would come from the CRM and intro data: fixed per deal so they don't jump around. */
function demoFacts(deal: NewsItem) {
  const seed = [...deal.id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) | 0;
  const rand = rng(seed);
  return {
    met: rand() < 0.3,
    metDaysBefore: 5 + Math.floor(rand() * 30),
    engagedDaysBefore: 10 + Math.floor(rand() * 70),
    engagedHow: ["a partner met them at a demo day", "a scout introduced them", "an associate cold-emailed them", "an angel in their network made an intro"][Math.floor(rand() * 4)],
  };
}

function daysBetween(earlier: string, later: string): number {
  return Math.round((new Date(later).getTime() - new Date(earlier).getTime()) / DAY);
}

const CITY_COUNTRY: Record<string, string> = { Singapore: "Singapore", "Ho Chi Minh City": "Vietnam", Pune: "India", Chennai: "India", Jakarta: "Indonesia" };

/** Sector for a company we only know from the news summary. */
function sectorFromText(text: string): string {
  const t = text.toLowerCase();
  if (/robot|warehouse|3pl/.test(t)) return "Logistics";
  if (/f&b|ordering|grocery store|retail/.test(t)) return "Commerce";
  if (/solar|energy|carbon/.test(t)) return "Climate";
  if (/insur|capital|payment|lending|treasury/.test(t)) return "Fintech";
  if (/data/.test(t)) return "Data infra";
  return "B2B SaaS";
}

/** Rounds from the last 30 days, built on the shared news feed. */
function recentRows(): RadarRow[] {
  const triage = getDb().triage;
  return NEWS.filter((n) => n.kind === "deal").map((deal) => {
    const firm = firmById.get(deal.firmId)!;
    const founder = deal.founderId ? getPerson(deal.founderId) : undefined;
    const facts = demoFacts(deal);

    // The winning fund's first touch: a real follow by someone at the firm if we have one, else demo data.
    const firmInvestors = new Set(INVESTORS.filter((v) => v.firmId === deal.firmId).map((v) => v.id));
    const follow = founder
      ? FOLLOW_EVENTS.filter((e) => firmInvestors.has(e.investorId) && e.target.personId === founder.id && e.at < deal.at).at(-1)
      : undefined;
    const firmEngagedDaysBefore = follow ? daysBetween(follow.at, deal.at) : facts.engagedDaysBefore;
    const firmEngagedHow = follow ? "an investor there followed them on X" : facts.engagedHow;

    if (!founder) {
      const city = Object.keys(CITY_COUNTRY).find((c) => deal.summary.includes(c));
      return { deal, firm, miss: "never-saw" as const, firmEngagedDaysBefore, firmEngagedHow, country: city ? CITY_COUNTRY[city] : "Singapore", sector: sectorFromText(deal.summary) };
    }
    const weFlaggedDaysBefore = Math.max(0, daysBetween(founder.signal.date, deal.at));
    const reachedOut = triage[founder.id] && triage[founder.id].status !== "dismissed";
    const met = reachedOut || facts.met;
    return {
      deal,
      firm,
      founder,
      miss: met ? ("met-lost" as const) : ("saw-no-action" as const),
      weFlaggedDaysBefore,
      firmEngagedDaysBefore,
      firmEngagedHow,
      metOn: met ? new Date(new Date(deal.at).getTime() - Math.min(facts.metDaysBefore, weFlaggedDaysBefore) * DAY).toISOString() : undefined,
      country: founder.country,
      sector: founder.sectors[0] ?? "B2B SaaS",
    };
  });
}

// Older sample rounds (31 to 365 days ago), so the date range and the monthly trend have history.
// Fixed seed: the same rounds every load. Founders here are invented names, not FirstSignal profiles.
const HISTORY_PLACES: [string, string][] = [
  ["Singapore", "Singapore"], ["Singapore", "Singapore"], ["Indonesia", "Jakarta"], ["Indonesia", "Bandung"], ["India", "Bengaluru"], ["India", "Mumbai"],
  ["Vietnam", "Hanoi"], ["Philippines", "Manila"], ["Thailand", "Bangkok"], ["Malaysia", "Kuala Lumpur"], ["Australia", "Sydney"], ["Australia", "Melbourne"],
];
const HISTORY_SECTORS: Record<string, string[]> = {
  "AI infra": ["GPU scheduling for model training", "evaluation tooling for LLM apps"],
  "Developer tools": ["a testing platform for mobile teams", "preview environments for every pull request"],
  Fintech: ["a treasury tool for regional finance teams", "cross-border payouts for marketplaces"],
  Commerce: ["live-selling software for D2C brands", "a wholesale marketplace for warungs"],
  Logistics: ["route planning for last-mile fleets", "cold-chain tracking for pharma"],
  Healthtech: ["clinic management for GP networks", "remote monitoring for diabetes care"],
  Climate: ["carbon accounting for exporters", "EV battery swapping for motorbikes"],
  "B2B SaaS": ["field-service software for SMEs", "AI procurement for manufacturers"],
  Consumer: ["a savings app for gig workers", "a social fitness app"],
  Edtech: ["AI tutoring for exam prep", "upskilling for frontline staff"],
  "Data infra": ["a streaming warehouse for fintechs", "data contracts for analytics teams"],
};
const HISTORY_NAMES_A = ["Arbor", "Brisk", "Cinder", "Dune", "Fable", "Grove", "Harbor", "Iris", "Juno", "Kestrel", "Lattice", "Meridian", "Nova", "Opal", "Pebble", "Quarry", "Ripple", "Summit", "Thistle", "Umber", "Vertex", "Willow", "Yonder", "Zephyr", "Alder", "Basalt", "Cobalt", "Delta", "Ember", "Flint", "Garnet", "Helix", "Indigo", "Jasper", "Kelp", "Lumen", "Mantis", "Nimbus"];
const HISTORY_NAMES_B = ["Labs", "AI", "Works", "Cloud", "Pay", "Health", "Logic", "Stack", "Grid", "Data"];
const HISTORY_FOUNDERS = ["Aditi Rao", "Ben Tan", "Chloe Lim", "Dimas Pratama", "Erin Walsh", "Farhan Aziz", "Gia Nguyen", "Hiro Sato", "Isha Mehta", "Jun Park", "Kavya Iyer", "Liam Chen", "Maya Santos", "Nadia Rahman", "Oscar Reyes", "Priya Nair", "Quinn Ho", "Rizal Hakim", "Sara Lee", "Tran Minh", "Uma Desai", "Vikram Shah", "Wen Li", "Yusuf Ali"];
const HISTORY_HOW = ["a partner met them at a demo day", "a scout introduced them", "an associate cold-emailed them", "an angel in their network made an intro"];

function historyRows(): RadarRow[] {
  const rand = rng(20261217);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  const now = Date.now();
  const used = new Set<string>();
  const rows: RadarRow[] = [];
  for (let i = 0; i < 300; i++) {
    const daysAgo = 31 + Math.floor(rand() * 334);
    // Coverage improves over the year: older rounds are more often founders we never saw.
    const age = daysAgo / 365;
    const r = rand();
    const miss: MissKind = r < 0.12 + 0.3 * age ? "never-saw" : r < 0.62 + 0.1 * age ? "saw-no-action" : "met-lost";
    let company = `${pick(HISTORY_NAMES_A)} ${pick(HISTORY_NAMES_B)}`;
    if (used.has(company)) continue;
    used.add(company);
    const [country, city] = pick(HISTORY_PLACES);
    const sector = pick(Object.keys(HISTORY_SECTORS));
    const what = pick(HISTORY_SECTORS[sector]);
    const stageRoll = rand();
    const round = stageRoll < 0.35 ? "Pre-seed" : stageRoll < 0.8 ? "Seed" : "Series A";
    const amount = round === "Pre-seed" ? 0.5 + rand() * 2 : round === "Seed" ? 2 + rand() * 6 : 8 + rand() * 14;
    const firm = pick(FIRMS);
    const founderName = pick(HISTORY_FOUNDERS);
    const at = new Date(now - daysAgo * DAY).toISOString();
    const firmEngagedDaysBefore = 10 + Math.floor(rand() * 70);
    const weFlaggedDaysBefore = miss === "never-saw" ? undefined : 7 + Math.floor(rand() * 100);
    const metDaysBefore = 5 + Math.floor(rand() * 30);
    rows.push({
      deal: {
        id: `radar-h${i}`,
        kind: "deal",
        at,
        firmId: firm.id,
        coInvestorIds: [],
        headline: `${company} raises ${round}`,
        summary: `${company}, founded by ${founderName} in ${city}, is building ${what}.`,
        round,
        amountUsdM: Math.round(amount * 10) / 10,
        company,
      },
      firm,
      miss,
      weFlaggedDaysBefore,
      firmEngagedDaysBefore,
      firmEngagedHow: pick(HISTORY_HOW),
      metOn: miss === "met-lost" ? new Date(new Date(at).getTime() - Math.min(metDaysBefore, weFlaggedDaysBefore ?? metDaysBefore) * DAY).toISOString() : undefined,
      country,
      sector,
      founderName,
    });
  }
  return rows;
}

const HISTORY = historyRows();

/** Every missed round in the last 12 months, newest first. */
export function radarRows(): RadarRow[] {
  return [...recentRows(), ...HISTORY].sort((a, b) => new Date(b.deal.at).getTime() - new Date(a.deal.at).getTime());
}

export function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function weeks(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? "day" : "days"}`;
  return `${Math.round(days / 7)} weeks`;
}
