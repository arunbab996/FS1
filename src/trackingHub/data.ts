import { SEED_PEOPLE } from "../associate/data/seed";
import { CURRENT_USER_NAME } from "../utils/currentUser";
import { FOLLOW_EVENTS, INVESTORS, firmById } from "../tracking/data";
import type {
  CompanyMetric,
  EventTarget,
  MoveSubtype,
  ProfileSnapshot,
  TrackedCompany,
  TrackedPerson,
  TrackingEvent,
  TrackingSource,
} from "./types";

/**
 * Demo data for Tracking, invented for the prototype. It extends Investor Tracking's data: its
 * investors become Network people, its X follows become follow events, and FirstSignal people
 * (Ishita Desai, Kavya Iyer, ...) appear as targets and talent, so Converging links up across views.
 * Every person and company here is invented, apart from the colleagues named as owners and passers.
 */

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
const rand = rng(3122026);
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = Date.now();
const startOfToday = (() => {
  const d = new Date(NOW);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
})();
const hoursIntoToday = Math.max(0.5, (NOW - startOfToday) / HOUR);

/** A time `days` days ago; day 0 is always earlier today. */
function ago(days: number, hourJitter = rand()): string {
  if (days <= 0) return new Date(NOW - Math.max(0.1, hourJitter * (hoursIntoToday - 0.1)) * HOUR).toISOString();
  return new Date(startOfToday - (days - 1) * DAY - (0.5 + hourJitter * 23) * HOUR).toISOString();
}

export const ME = CURRENT_USER_NAME;
export const OWNERS = [ME, "Hongfei Xia", "Raynard Lao", "Alex Rankin", "Joshua Lim"];

// ── Sources ────────────────────────────────────────────────────────────────

export const SOURCES: TrackingSource[] = [
  { id: "src-passed", type: "passed", label: "Passed signals", owner: "Rule", isRule: true, createdOn: "2026-03-02" },
  { id: "src-ai", type: "scout_list", label: "APAC AI researchers", owner: ME, createdOn: "2026-06-11" },
  { id: "src-grab", type: "scout_list", label: "Ex-Grab PMs", owner: "Raynard Lao", createdOn: "2026-05-20" },
  { id: "src-salesnav-fintech", type: "sales_nav", label: "Sales Nav: SEA fintech operators", owner: "Joshua Lim", createdOn: "2026-08-03" },
  { id: "src-salesnav-anz", type: "sales_nav", label: "Sales Nav: ANZ senior engineers", owner: "Alex Rankin", createdOn: "2026-09-14" },
  { id: "src-crosshair", type: "crosshair", label: "Crosshair", owner: "Hongfei Xia", createdOn: "2026-04-28" },
  { id: "src-manual", type: "manual", label: "Manual", owner: ME, createdOn: "2026-01-15" },
  { id: "src-firm", type: "firm", label: "Investor firms", owner: ME, createdOn: "2026-10-01" },
];
const sourceById = new Map(SOURCES.map((s) => [s.id, s]));
const src = (id: string) => ({ type: sourceById.get(id)!.type, label: sourceById.get(id)!.label });

// ── Talent ─────────────────────────────────────────────────────────────────

type MoveSpec = [MoveSubtype, number, string?];

interface TalentSpec {
  name: string;
  city: string;
  country: string;
  title: string;
  company: string;
  source: string;
  owner?: string;
  inFirstSignal?: boolean;
  passed?: { by: string; on: string; signalType: string };
  moves: MoveSpec[];
}

const TALENT: TalentSpec[] = [
  { name: "Priya Raman", city: "Singapore", country: "Singapore", title: "Senior Product Manager", company: "Grab", source: "src-passed", passed: { by: "Hongfei Xia", on: "2026-03-18", signalType: "Exploring" }, moves: [["profile_edit", 9], ["started_company", 0, "Loop Labs"]] },
  { name: "Wei Ling Tan", city: "Singapore", country: "Singapore", title: "ML Research Scientist", company: "Sea AI Lab", source: "src-ai", moves: [["profile_edit", 16], ["stealth_or_exploring", 3]] },
  { name: "Darren Lau", city: "Singapore", country: "Singapore", title: "Staff Engineer", company: "Stripe", source: "src-salesnav-fintech", moves: [["new_job", 6, "Airwallex"]] },
  { name: "Kai Ming Ho", city: "Singapore", country: "Singapore", title: "Head of Growth", company: "Carousell", source: "src-passed", passed: { by: "Raynard Lao", on: "2026-05-07", signalType: "Investor Interest" }, moves: [["left_job", 1]] },
  { name: "Jun Wei Lim", city: "Singapore", country: "Singapore", title: "Senior Product Manager", company: "Shopee", source: "src-grab", moves: [["profile_edit", 22], ["title_change", 8, "Head of Product"]] },
  { name: "Ravi Iyer", city: "Singapore", country: "Singapore", title: "Product Manager", company: "Grab", source: "src-grab", moves: [["stealth_or_exploring", 12], ["profile_edit", 2]] },
  { name: "Farah Aziz", city: "Singapore", country: "Singapore", title: "Head of Operations", company: "Ninja Van", source: "src-passed", passed: { by: "Hongfei Xia", on: "2026-07-22", signalType: "New Company" }, moves: [["new_job", 4, "Founding COO at Kinship Health"]] },
  { name: "Rizal Pratama", city: "Jakarta", country: "Indonesia", title: "VP Engineering", company: "Xendit", source: "src-passed", passed: { by: "Joshua Lim", on: "2026-04-02", signalType: "Stealth" }, moves: [["started_company", 2, "Kas Labs"], ["profile_edit", 1]] },
  { name: "Anindya Putri", city: "Jakarta", country: "Indonesia", title: "Product Lead", company: "Tokopedia", source: "src-grab", moves: [["profile_edit", 5], ["profile_edit", 14]] },
  { name: "Bima Santoso", city: "Jakarta", country: "Indonesia", title: "Senior Data Scientist", company: "Gojek", source: "src-crosshair", moves: [["title_change", 3, "Co-founder"]] },
  { name: "Sekar Wulandari", city: "Bandung", country: "Indonesia", title: "Engineering Manager", company: "Traveloka", source: "src-manual", moves: [["profile_edit", 0], ["profile_edit", 11]] },
  { name: "Citra Maharani", city: "Jakarta", country: "Indonesia", title: "Senior Engineer", company: "Bukalapak", source: "src-manual", moves: [["left_job", 9]] },
  { name: "Quang Nguyen", city: "Ho Chi Minh City", country: "Vietnam", title: "Senior ML Engineer", company: "VNG", source: "src-ai", moves: [["stealth_or_exploring", 6]] },
  { name: "Thu Ha Le", city: "Hanoi", country: "Vietnam", title: "Product Manager", company: "MoMo", source: "src-passed", passed: { by: "Alex Rankin", on: "2026-09-10", signalType: "Exploring" }, moves: [["new_job", 5, "Head of Product at Paywise Asia"]] },
  { name: "Bao Tran", city: "Ho Chi Minh City", country: "Vietnam", title: "CTO", company: "Tiki", source: "src-salesnav-fintech", moves: [["profile_edit", 19], ["left_job", 15]] },
  { name: "Miguel Santos", city: "Manila", country: "Philippines", title: "Head of Product", company: "GCash", source: "src-salesnav-fintech", moves: [["title_change", 2, "Chief Product Officer"]] },
  { name: "Bea Villanueva", city: "Manila", country: "Philippines", title: "Growth Manager", company: "Maya", source: "src-manual", moves: [["profile_edit", 1], ["profile_edit", 7]] },
  { name: "Paolo Reyes", city: "Cebu", country: "Philippines", title: "Software Engineer", company: "Kumu", source: "src-crosshair", moves: [["profile_edit", 3]] },
  { name: "Nattapong Chaiyasit", city: "Bangkok", country: "Thailand", title: "Engineering Lead", company: "Agoda", source: "src-ai", moves: [["new_job", 10, "LINE MAN Wongnai"], ["profile_edit", 4]] },
  { name: "Pimchanok Srisuk", city: "Bangkok", country: "Thailand", title: "Product Manager", company: "Ascend Money", source: "src-passed", passed: { by: "Hongfei Xia", on: "2026-06-30", signalType: "Investor Interest" }, moves: [["profile_edit", 0], ["profile_edit", 6]] },
  { name: "Hafiz Rahman", city: "Kuala Lumpur", country: "Malaysia", title: "Operations Director", company: "Carsome", source: "src-passed", passed: { by: "Raynard Lao", on: "2026-08-14", signalType: "Exploring" }, moves: [["stealth_or_exploring", 1]] },
  { name: "Mei Xin Lee", city: "Kuala Lumpur", country: "Malaysia", title: "Data Lead", company: "Grab", source: "src-grab", moves: [["new_job", 13, "Shopee"], ["profile_edit", 3]] },
  { name: "Arjun Menon", city: "Bengaluru", country: "India", title: "Principal Engineer", company: "Razorpay", source: "src-passed", passed: { by: "Joshua Lim", on: "2026-02-26", signalType: "Investor Interest" }, moves: [["profile_edit", 1], ["profile_edit", 18]] },
  { name: "Sneha Kulkarni", city: "Bengaluru", country: "India", title: "Senior Product Manager", company: "Swiggy", source: "src-salesnav-fintech", moves: [["left_job", 4]] },
  { name: "Rahul Bhatia", city: "Bengaluru", country: "India", title: "ML Engineer", company: "Flipkart", source: "src-ai", moves: [["started_company", 4, "Ganit AI"]] },
  { name: "Deepa Krishnan", city: "Mumbai", country: "India", title: "Director of Product", company: "Zerodha", source: "src-manual", moves: [["title_change", 7, "VP Product"]] },
  { name: "Varun Shetty", city: "Pune", country: "India", title: "Founding Engineer", company: "Postman", source: "src-crosshair", moves: [["profile_edit", 2], ["profile_edit", 12]] },
  { name: "Ankit Saxena", city: "Bengaluru", country: "India", title: "Research Scientist", company: "Google DeepMind", source: "src-ai", moves: [["profile_edit", 0]] },
  { name: "Hannah Price", city: "Sydney", country: "Australia", title: "Product Lead", company: "Canva", source: "src-passed", passed: { by: "Alex Rankin", on: "2026-03-05", signalType: "New Company" }, moves: [["left_job", 2]] },
  { name: "Lachlan Burke", city: "Melbourne", country: "Australia", title: "Staff Engineer", company: "Atlassian", source: "src-salesnav-anz", moves: [["new_job", 9, "Airwallex"]] },
  { name: "Zoe Mitchell", city: "Sydney", country: "Australia", title: "Head of Design", company: "SafetyCulture", source: "src-manual", moves: [["profile_edit", 5]] },
  { name: "Aroha Ngata", city: "Wellington", country: "New Zealand", title: "Engineering Manager", company: "Xero", source: "src-salesnav-anz", moves: [["stealth_or_exploring", 11]] },
  { name: "Liam O'Connor", city: "Auckland", country: "New Zealand", title: "Product Manager", company: "Rocket Lab", source: "src-salesnav-anz", moves: [["profile_edit", 1], ["profile_edit", 15]] },
  { name: "Ella Thompson", city: "Auckland", country: "New Zealand", title: "Data Scientist", company: "Xero", source: "src-crosshair", moves: [["new_job", 6, "Kinship Health"]] },
];

/** FirstSignal people we also track as talent, so cross-links work. */
const FS_TALENT: { name: string; source: string }[] = [
  { name: "Ishita Desai", source: "src-crosshair" },
  { name: "Miguel Mendoza", source: "src-manual" },
  { name: "Kavya Iyer", source: "src-ai" },
  { name: "Aditya Menon", source: "src-manual" },
  { name: "Ishita Agarwal", source: "src-crosshair" },
  { name: "Karthik Krishnan", source: "src-manual" },
];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/(^-|-$)/g, "");

function addedOn(i: number): string {
  return new Date(NOW - (40 + ((i * 37) % 200)) * DAY).toISOString();
}

const talentPeople: TrackedPerson[] = TALENT.map((t, i) => ({
  id: `t-${slug(t.name)}`,
  name: t.name,
  headline: `${t.title} at ${t.company}`,
  location: t.city === t.country ? t.city : `${t.city}, ${t.country}`,
  country: t.country,
  linkedinUrl: `linkedin.com/in/${slug(t.name)}`,
  xHandle: i % 3 === 0 ? slug(t.name).replace(/-/g, "") : undefined,
  roles: ["talent"],
  watch: { moves: true, engagement: false, follows: false },
  source: src(t.source),
  owner: t.passed?.by ?? t.owner ?? OWNERS[i % OWNERS.length],
  addedOn: t.passed ? new Date(t.passed.on).toISOString() : addedOn(i),
  inFirstSignal: Boolean(t.passed) || i % 4 === 1,
  signalScore: t.passed ? 6 + Math.round(rand() * 30) / 10 : undefined,
  passed: t.passed,
}));

const fsTalentPeople: TrackedPerson[] = FS_TALENT.flatMap(({ name, source }, i) => {
  const p = SEED_PEOPLE.find((s) => s.name === name && !s.incomingBatch);
  if (!p) return [];
  return [
    {
      id: `t-${slug(name)}`,
      name,
      headline: p.headline,
      location: p.city === p.country ? p.city : `${p.city}, ${p.country}`,
      country: p.country,
      linkedinUrl: `linkedin.com/in/${slug(name)}`,
      roles: ["talent" as const],
      watch: { moves: true, engagement: false, follows: false },
      source: src(source),
      owner: OWNERS[(i + 2) % OWNERS.length],
      addedOn: addedOn(i + 50),
      inFirstSignal: true,
      fsPersonId: p.id,
    },
  ];
});

// ── Network: investors (from Investor Tracking) and operators/angels ──────

export const investorPeople: TrackedPerson[] = INVESTORS.map((v) => {
  const firm = firmById.get(v.firmId)!;
  return {
    id: `inv-${v.id}`,
    name: v.name,
    headline: `${v.title} at ${firm.name}`,
    location: firm.hq.split(" · ")[0],
    country: "",
    xHandle: v.handle,
    roles: ["network"],
    watch: { moves: false, engagement: true, follows: true },
    source: { type: "firm", label: firm.name },
    owner: ME,
    addedOn: "2026-10-01T00:00:00.000Z",
    firmId: v.firmId,
    investorId: v.id,
    networkKind: "investor",
    inFirstSignal: false,
  };
});

const OPERATORS: { name: string; headline: string; city: string; country: string; kind: "operator" | "angel"; source: string; owner: string }[] = [
  { name: "Nam Tran", headline: "Angel investor · ex-VP Engineering at VNG", city: "Ho Chi Minh City", country: "Vietnam", kind: "angel", source: "src-crosshair", owner: "Hongfei Xia" },
  { name: "Dewi Kartika", headline: "COO at a Series B logistics company · ex-Gojek", city: "Jakarta", country: "Indonesia", kind: "operator", source: "src-crosshair", owner: "Joshua Lim" },
  { name: "Rohan Pai", headline: "Angel investor · ex-Product at Flipkart", city: "Bengaluru", country: "India", kind: "angel", source: "src-manual", owner: ME },
  { name: "Sarah Lim", headline: "Head of Platform at a Singapore fintech", city: "Singapore", country: "Singapore", kind: "operator", source: "src-crosshair", owner: "Raynard Lao" },
  { name: "Tom Whitaker", headline: "Angel investor · ex-Xero", city: "Auckland", country: "New Zealand", kind: "angel", source: "src-manual", owner: "Alex Rankin" },
  { name: "Ploy Siriwat", headline: "VP Operations at a Bangkok marketplace", city: "Bangkok", country: "Thailand", kind: "operator", source: "src-crosshair", owner: ME },
];

const operatorPeople: TrackedPerson[] = OPERATORS.map((o, i) => ({
  id: `n-${slug(o.name)}`,
  name: o.name,
  headline: o.headline,
  location: o.city === o.country ? o.city : `${o.city}, ${o.country}`,
  country: o.country,
  linkedinUrl: `linkedin.com/in/${slug(o.name)}`,
  xHandle: i % 2 === 0 ? slug(o.name).replace(/-/g, "") : undefined,
  roles: ["network"],
  watch: { moves: false, engagement: true, follows: true },
  source: src(o.source),
  owner: o.owner,
  addedOn: addedOn(i + 80),
  networkKind: o.kind,
  inFirstSignal: false,
}));

export const BASE_PEOPLE: TrackedPerson[] = [...talentPeople, ...fsTalentPeople, ...operatorPeople, ...investorPeople];
const personByName = new Map(BASE_PEOPLE.map((p) => [p.name, p]));

// ── Targets ────────────────────────────────────────────────────────────────

/** People and companies outside FirstSignal that the network engages with. */
const OUTSIDE: { name: string; headline: string; founder: boolean; company?: boolean }[] = [
  { name: "Ayesha Siddiqui", headline: "Building in stealth · ex-Zepto · Bengaluru", founder: true },
  { name: "Tran Minh Khoa", headline: "Co-founder at Kopi Labs · Ho Chi Minh City", founder: true },
  { name: "Lina Hartati", headline: "Founder, Stealth · ex-Traveloka · Jakarta", founder: true },
  { name: "Joel Fernandes", headline: "Building something new · ex-Swiggy · Bengaluru", founder: true },
  { name: "Grace Tan", headline: "Product at a Singapore insurtech", founder: false },
  { name: "Arif Hakim", headline: "Engineering Manager at Carsome · Kuala Lumpur", founder: false },
  { name: "Siddharth Rao", headline: "Founder at Monsoon Data · Pune", founder: true },
  { name: "Maya Chen", headline: "Partner at an angel syndicate · Sydney", founder: false },
  { name: "Kopi Labs", headline: "AI ordering for F&B chains · Ho Chi Minh City", founder: false, company: true },
  { name: "Tidepool Robotics", headline: "Warehouse picking robots · Singapore", founder: false, company: true },
  { name: "Daniel Okafor", headline: "Senior Engineer at Atlassian · Sydney", founder: false },
  { name: "Nurul Huda", headline: "Founder, Stealth · ex-Grab · Kuala Lumpur", founder: true },
];

function outsideTarget(o: (typeof OUTSIDE)[number]): EventTarget {
  return { kind: o.company ? "company" : "person", name: o.name, headline: o.headline, key: `out:${slug(o.name)}`, inFirstSignal: false, isFounder: o.founder };
}

function personTarget(p: TrackedPerson): EventTarget {
  return {
    kind: "person",
    name: p.name,
    headline: p.headline,
    key: p.fsPersonId ? `fs:${p.fsPersonId}` : `tr:${p.id}`,
    fsPersonId: p.fsPersonId,
    inFirstSignal: p.inFirstSignal,
    isFounder: /founder|stealth|building/i.test(p.headline),
  };
}

const FS_TARGETS: EventTarget[] = SEED_PEOPLE.filter((p) => !p.incomingBatch)
  .slice(0, 60)
  .map((p) => ({
    kind: "person" as const,
    name: p.name,
    headline: `${p.headline} · ${p.city}`,
    key: `fs:${p.id}`,
    fsPersonId: p.id,
    inFirstSignal: true,
    isFounder: /founder|stealth|building/i.test(p.headline),
  }));

// ── Events ─────────────────────────────────────────────────────────────────

const events: TrackingEvent[] = [];
let counter = 0;
const nextId = () => `e${++counter}`;

const ABOUTS = [
  "Building products for the next billion users in Southeast Asia.",
  "I like hard infrastructure problems and small, senior teams.",
  "Previously scaled teams across three markets. Mentor at a local accelerator.",
  "Interested in fintech, payments and anything that moves money faster.",
];

function moveSummary(p: TrackedPerson, subtype: MoveSubtype, before: ProfileSnapshot, after: ProfileSnapshot, edit?: string): string {
  const name = `**${p.name}**`;
  switch (subtype) {
    case "started_company":
      return `${name} started a new company, **${after.company}**.`;
    case "stealth_or_exploring":
      return after.headline.startsWith("Exploring")
        ? `${name} changed their headline to “Exploring what's next”. Left **${before.company}**.`
        : `${name} is “Building something new”. Left **${before.company}**.`;
    case "left_job":
      return `${name} left **${before.company}**. No new role yet.`;
    case "new_job":
      return `${name} joined **${after.company}** as ${after.title}.`;
    case "title_change":
      return `${name} is now ${after.title} at **${after.company}**.`;
    default:
      return edit === "website"
        ? `${name} added a website to their profile.`
        : edit === "headline"
          ? `${name} tweaked their headline.`
          : `${name} updated their About section.`;
  }
}

function addMoves(p: TrackedPerson, company: string, title: string, moves: MoveSpec[], headline = `${title} at ${company}`) {
  let current: ProfileSnapshot = { headline, company, title, location: p.location, about: pick(ABOUTS), website: "" };
  // Oldest first, so each diff starts from the previous change.
  for (const [subtype, days, arg] of [...moves].sort((a, b) => b[1] - a[1])) {
    const before = current;
    let after: ProfileSnapshot = { ...before };
    let edit: string | undefined;
    switch (subtype) {
      case "started_company":
        after = { ...before, company: arg!, title: "Co-founder & CEO", headline: `Co-founder & CEO at ${arg} · ex-${before.company}`, about: `Building ${arg}. ${before.about}` };
        break;
      case "stealth_or_exploring":
        after = rand() < 0.5
          ? { ...before, company: "Stealth", title: "Founder", headline: `Building something new · ex-${before.company}` }
          : { ...before, company: "", title: "", headline: `Exploring what's next · ex-${before.company}` };
        break;
      case "left_job":
        after = { ...before, company: "", title: "", headline: `ex-${before.title} at ${before.company}` };
        break;
      case "new_job": {
        const [newTitle, newCompany] = arg!.includes(" at ") ? arg!.split(" at ") : [before.title, arg!];
        after = { ...before, company: newCompany, title: newTitle, headline: `${newTitle} at ${newCompany}` };
        break;
      }
      case "title_change":
        after = { ...before, title: arg!, headline: `${arg} at ${before.company}` };
        break;
      case "profile_edit":
        edit = pick(["about", "website", "headline"]);
        after =
          edit === "website"
            ? { ...before, website: `${slug(p.name).split("-")[0]}.dev` }
            : edit === "headline"
              ? { ...before, headline: `${before.headline} · Mentor` }
              : { ...before, about: `${before.about} ${pick(ABOUTS)}` };
        break;
    }
    events.push({
      id: nextId(),
      type: "move",
      subtype,
      personId: p.id,
      occurredAt: ago(days),
      summary: moveSummary(p, subtype, before, after, edit),
      detail: { before, after, company: after.company || before.company },
    });
    current = after;
  }
  // The profile now reads as the latest snapshot.
  p.headline = current.headline || p.headline;
}

TALENT.forEach((t) => addMoves(personByName.get(t.name)!, t.company, t.title, t.moves));
fsTalentPeople.forEach((p, i) => {
  if (i % 2 === 0) addMoves(p, "", "", [["profile_edit", 3 + i * 2]], p.headline);
});

const COMMENTS = [
  "Congrats on the launch!",
  "This is a great write-up on hiring your first engineers.",
  "Would love to compare notes on this.",
  "Big milestone. Well deserved.",
  "Exactly the problem we saw at our last company.",
];
const POSTS = [
  "shared that they're starting something new",
  "posted about their first 100 customers",
  "wrote about leaving a big-tech job",
  "posted a hiring update for founding engineers",
  "shared a demo of their product",
];

function engage(actor: TrackedPerson, target: EventTarget, days: number, kind?: "like" | "reaction" | "comment" | "share") {
  const k = kind ?? pick(["like", "like", "reaction", "comment", "share"] as const);
  const verb = k === "comment" ? "commented on" : k === "reaction" ? "reacted to" : k === "share" ? "shared" : "liked";
  events.push({
    id: nextId(),
    type: "engagement",
    personId: actor.id,
    occurredAt: ago(days),
    summary: `**${actor.name}** ${verb} a post by **${target.name}**.`,
    detail: { target, kind: k, postUrl: `linkedin.com/feed/update/demo-${counter}`, postSnippet: k === "comment" ? pick(COMMENTS) : `${target.name} ${pick(POSTS)}` },
  });
}

function follow(actor: TrackedPerson, target: EventTarget, at: string) {
  events.push({ id: nextId(), type: "follow", personId: actor.id, occurredAt: at, summary: `**${actor.name}** followed **${target.name}** on X.`, detail: { target } });
}

const op = (name: string) => personByName.get(name)!;
const talentTargets = [...talentPeople, ...fsTalentPeople].map(personTarget);
const outsideTargets = OUTSIDE.map(outsideTarget);

// Nam Tran's busy day: 23 engagements today, the roll-up case.
const namTargets = [...outsideTargets.slice(0, 6), ...FS_TARGETS.slice(0, 9), ...talentTargets.slice(0, 8)];
namTargets.forEach((t) => engage(op("Nam Tran"), t, 0));

// Everyday engagement from the other operators and angels, across the month.
for (const name of ["Dewi Kartika", "Rohan Pai", "Sarah Lim", "Tom Whitaker", "Ploy Siriwat", "Nam Tran"]) {
  const count = 6 + Math.floor(rand() * 6);
  for (let i = 0; i < count; i++) {
    const pool = rand() < 0.3 ? outsideTargets : rand() < 0.6 ? FS_TARGETS : talentTargets;
    engage(op(name), pick(pool), 1 + Math.floor(Math.pow(rand(), 1.3) * 29));
  }
}

// Converging, planted: one target across X and LinkedIn, one on LinkedIn only.
const ayesha = outsideTargets[0];
follow(investorPeople.find((v) => v.investorId === "peak-xv-3")!, ayesha, ago(2));
follow(investorPeople.find((v) => v.investorId === "east-ventures-2")!, ayesha, ago(3));
engage(op("Dewi Kartika"), ayesha, 1, "comment");
const rahul = personTarget(personByName.get("Rahul Bhatia")!);
engage(op("Rohan Pai"), rahul, 2, "comment");
engage(op("Sarah Lim"), rahul, 1, "reaction");
const priya = personTarget(personByName.get("Priya Raman")!);
engage(op("Dewi Kartika"), priya, 0, "comment");
follow(investorPeople.find((v) => v.investorId === "antler-1")!, priya, ago(0));

// Investor Tracking's X follows, as follow events.
for (const e of FOLLOW_EVENTS) {
  const actor = investorPeople.find((v) => v.investorId === e.investorId);
  if (!actor) continue;
  const fs = e.target.personId;
  const target: EventTarget = {
    kind: e.target.kind,
    name: e.target.name,
    headline: e.target.bio,
    key: fs ? (e.target.kind === "person" ? `fs:${fs}` : `co:${slug(e.target.name)}`) : `out:${slug(e.target.name)}`,
    fsPersonId: e.target.kind === "person" ? fs : undefined,
    inFirstSignal: Boolean(fs),
    isFounder: /founder|stealth|building|startup/i.test(e.target.bio),
  };
  follow(actor, target, e.at);
}

// ── Companies ──────────────────────────────────────────────────────────────

const COMPANY_SPECS: [string, string, TrackedCompany["tag"], string, [CompanyMetric, number, 3 | 6 | 12, number][]][] = [
  ["Paywise Asia", "Cross-border payouts for SEA freelancers", "portfolio", "Singapore", [["web traffic", 22.6, 6, 2], ["headcount", 18, 6, 9]]],
  ["Kinship Health", "Clinic software for independent GPs", "portfolio", "Sydney", [["app downloads", 41.2, 3, 1], ["headcount", 12, 6, 14]]],
  ["Terra Rail", "Freight booking for Indonesian shippers", "portfolio", "Jakarta", [["web traffic", -14.3, 3, 4]]],
  ["Loop Labs", "Embedded lending for marketplace sellers", "tracked", "Singapore", [["social followers", 64, 3, 0]]],
  ["Kas Labs", "Treasury tools for Indonesian SMEs", "tracked", "Jakarta", [["web traffic", 38.5, 3, 1]]],
  ["Ganit AI", "Maths tutoring with AI for Indian schools", "tracked", "Bengaluru", [["app downloads", 27.9, 3, 3]]],
  ["Kopi Labs", "AI ordering for F&B chains", "tracked", "Ho Chi Minh City", [["web traffic", 15.1, 6, 6], ["headcount", 33, 12, 20]]],
  ["Tidepool Robotics", "Warehouse picking robots", "tracked", "Singapore", [["headcount", 25, 6, 8]]],
  ["Haven Stack", "Social app for hobby communities", "passed", "Jakarta", [["app downloads", 52.4, 3, 2]]],
  ["Monsoon Data", "Claims data infrastructure for insurers", "passed", "Pune", [["web traffic", -21.7, 6, 5]]],
  ["Lumbung", "Working capital for rural grocers", "passed", "Jakarta", [["headcount", 40, 12, 11]]],
  ["Brightwave Edu", "Upskilling bootcamps paid by income share", "tracked", "Manila", [["social followers", -8.2, 3, 16]]],
  ["Sable Stack", "Returns software for online sellers", "tracked", "Ho Chi Minh City", [["web traffic", 9.4, 3, 23]]],
];

export const BASE_COMPANIES: TrackedCompany[] = [
  ...COMPANY_SPECS.map(([name, oneLiner, tag, location], i) => ({
    id: `c-${slug(name)}`,
    name,
    oneLiner,
    tag,
    location,
    owner: OWNERS[i % OWNERS.length],
    signalDate: new Date(NOW - (20 + i * 9) * DAY).toISOString(),
  })),
  { id: "c-edge-infer", name: "edge-infer", oneLiner: "Open-source inference server for small GPUs", tag: "oss", location: "Singapore", owner: ME, signalDate: new Date(NOW - 33 * DAY).toISOString(), oss: { repo: "edgeinfer/edge-infer", stars: 4820, forks: 312 } },
  { id: "c-lumen-db", name: "lumen-db", oneLiner: "Embedded vector database written in Rust", tag: "oss", location: "Bengaluru", owner: "Joshua Lim", signalDate: new Date(NOW - 51 * DAY).toISOString(), oss: { repo: "lumendb/lumen-db", stars: 2190, forks: 144 } },
];

const metric = (companyId: string, name: string, m: CompanyMetric, delta: number, window: 3 | 6 | 12, days: number) =>
  events.push({
    id: nextId(),
    type: "company_metric",
    companyId,
    occurredAt: ago(days),
    summary: `**${name}** · ${m} ${delta > 0 ? "+" : ""}${delta}% in ${window} months`,
    detail: { metric: m, deltaPct: delta, windowMonths: window },
  });

COMPANY_SPECS.forEach(([name, , , , metrics]) => metrics.forEach(([m, d, w, days]) => metric(`c-${slug(name)}`, name, m, d, w, days)));
metric("c-edge-infer", "edge-infer", "GitHub stars", 31.4, 3, 1);
metric("c-lumen-db", "lumen-db", "GitHub stars", 12.8, 3, 7);

export const BASE_EVENTS: TrackingEvent[] = events.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

/** A target as an untracked person, for opening the drawer on someone we don't track yet. */
export function targetAsPerson(t: EventTarget): TrackedPerson {
  return {
    id: t.key,
    name: t.name,
    headline: t.headline,
    location: t.headline.split(" · ").at(-1) ?? "",
    country: "",
    roles: [],
    watch: { moves: false, engagement: false, follows: false },
    source: { type: "manual", label: "Not tracked" },
    owner: "",
    addedOn: "",
    inFirstSignal: t.inFirstSignal,
    fsPersonId: t.fsPersonId,
  };
}

export { personTarget };
