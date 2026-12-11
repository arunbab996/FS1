import type { Researcher } from "./types";

/**
 * The activity feed: what changed on researchers' profiles, and who they connected with.
 *
 * SAMPLE EVENTS for the prototype. They're generated from each researcher's real numbers
 * (an h-index rise ends at their actual h-index, a move names an institution from their
 * profile) but the changes themselves are made up. A live feed would diff weekly OpenAlex
 * snapshots and read investor connections from the LinkedIn/X tracking.
 * "Tracked" events are real: they come from the Track button in the Evertrace view.
 */
export type ActivityKind = "h_index" | "citations" | "moved" | "topic" | "papers" | "investor" | "tracked";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  authorId: string;
  at: Date;
  /** What happened, written to follow the researcher's name. */
  text: string;
  /** The thing that changed, shown in bold within `text`. */
  emphasis?: string;
}

export type ActivityGroup = "profile" | "investor" | "tracked";
export const GROUP_OF: Record<ActivityKind, ActivityGroup> = {
  h_index: "profile",
  citations: "profile",
  moved: "profile",
  topic: "profile",
  papers: "profile",
  investor: "investor",
  tracked: "tracked",
};
export const GROUPS: { id: ActivityGroup; label: string }[] = [
  { id: "profile", label: "Profile changes" },
  { id: "investor", label: "Investor connections" },
  { id: "tracked", label: "Tracked" },
];

const FUNDS = [
  "Blackbird",
  "Square Peg",
  "AirTree",
  "Antler",
  "Entrepreneur First",
  "Main Sequence",
  "Monk's Hill Ventures",
  "Wavemaker Partners",
  "Openspace Ventures",
  "Insignia Ventures",
  "Peak XV",
  "Lightspeed",
];
const ROLES = ["a partner", "a principal", "an investor", "a partner", "a talent investor"];
const MILESTONES = [100000, 50000, 20000, 10000, 5000, 2000, 1000];
const DAY = 86_400_000;
const WINDOW_DAYS = 30;

function rng(seed: string) {
  let x = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 2166136261) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 100000) / 100000;
  };
}

function eventFor(r: Researcher, kind: ActivityKind, rand: () => number): Omit<ActivityEvent, "id" | "authorId" | "at"> | null {
  switch (kind) {
    case "h_index": {
      if (r.h_index === null || r.h_index < 4) return null;
      const d = rand() < 0.3 ? 2 : 1;
      return { kind, text: `h-index rose from ${r.h_index - d} to ${r.h_index}`, emphasis: String(r.h_index) };
    }
    case "citations": {
      const m = MILESTONES.find((x) => (r.cited_by_count ?? 0) >= x);
      return m ? { kind, text: `passed ${m.toLocaleString("en-US")} total citations`, emphasis: m.toLocaleString("en-US") } : null;
    }
    case "moved": {
      const latest = r.last_known_institutions.find((i) => !r.local_institutions.includes(i) && i !== r.lab);
      return latest ? { kind, text: `now lists ${latest} as their latest institution`, emphasis: latest } : null;
    }
    case "topic": {
      const t = r.top_topics[r.top_topics.length - 1];
      return r.top_topics.length >= 2 && t ? { kind, text: `started publishing on ${t}`, emphasis: t } : null;
    }
    case "papers": {
      const n = 1 + Math.floor(rand() * 3);
      return r.local_papers ? { kind, text: `published ${n} new ${n === 1 ? "paper" : "papers"}` } : null;
    }
    case "investor": {
      const fund = FUNDS[Math.floor(rand() * FUNDS.length)];
      const role = ROLES[Math.floor(rand() * ROLES.length)];
      return { kind, text: `connected with ${role} at ${fund} on LinkedIn`, emphasis: fund };
    }
    default:
      return null;
  }
}

const WEIGHTED: ActivityKind[] = ["h_index", "h_index", "h_index", "citations", "moved", "moved", "topic", "topic", "papers", "papers", "investor", "investor"];

/** Every event in the last 30 days for these researchers, newest first. */
export function buildActivity(people: Researcher[], tracked: Record<string, string>, now = new Date()): ActivityEvent[] {
  const out: ActivityEvent[] = [];
  // Anchor sample events to midnight so they don't shift while the page is open.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  for (const r of people) {
    if (r.source === "evertrace") continue;
    const rand = rng(r.author_id);
    if (rand() > 0.3) continue;
    const used = new Set<ActivityKind>();
    const n = rand() < 0.3 ? 2 : 1;
    for (let tries = 0; used.size < n && tries < 8; tries++) {
      const kind = WEIGHTED[Math.floor(rand() * WEIGHTED.length)];
      if (used.has(kind)) continue;
      const e = eventFor(r, kind, rand);
      if (!e) continue;
      used.add(kind);
      const daysAgo = Math.floor(rand() ** 1.4 * WINDOW_DAYS);
      const at = new Date(today - daysAgo * DAY + (8 + rand() * 11) * 3_600_000);
      out.push({ ...e, id: `${r.author_id}-${kind}`, authorId: r.author_id, at: at > now ? new Date(today + rand() * (now.getTime() - today)) : at });
    }
  }
  for (const [id, iso] of Object.entries(tracked))
    out.push({ id: `${id}-tracked`, kind: "tracked", authorId: id, at: new Date(iso), text: "was tracked from Evertrace and added to the database" });
  return out.sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** "Today", "Yesterday", "Monday, Dec 8" this week, else "Dec 2". */
export function dayLabel(d: Date, now = new Date()) {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(now) - start(d)) / DAY);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "3h ago", "2d ago". */
export function ago(d: Date, now = new Date()) {
  const m = Math.max(0, Math.round((now.getTime() - d.getTime()) / 60000));
  if (m < 60) return m <= 1 ? "just now" : `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
