import type { Country, Researcher, Seniority, Tier } from "./types";

/**
 * New researchers surfaced by Evertrace, waiting for someone to review them.
 * SAMPLE DATA for the prototype: the people are fictional. Swap this for the Evertrace feed;
 * each record only needs the Researcher fields plus why and when it was surfaced.
 */
export interface Candidate extends Researcher {
  /** One line on why they surfaced (Evertrace), or the note left by whoever added them. */
  reason: string;
  /** When Evertrace surfaced them, or when someone added them (ISO date). */
  surfaced_at: string;
  /** Who added them by hand. */
  added_by?: string;
}

type Seed = {
  name: string;
  country: Country;
  tier: Tier;
  seniority: Seniority;
  inst: string;
  lab?: string;
  latest?: string[];
  h: number;
  cites: number;
  lastYr: number;
  works: number;
  since: number;
  local: number;
  llm: number;
  venue: number;
  led: number;
  topics: string[];
  startups?: string[];
  bigCos?: string[];
  linkedin?: boolean;
  reason: string;
  days: number;
};

const SEEDS: Seed[] = [
  { name: "Wei Ling Koh", country: "SG", tier: "B", seniority: "early", inst: "National University of Singapore", h: 9, cites: 1480, lastYr: 820, works: 21, since: 2020, local: 14, llm: 9, venue: 6, led: 8, topics: ["Natural Language Processing Techniques", "Topic Modeling", "Explainable Artificial Intelligence (XAI)"], reason: "Citations up 2.6× on last year, mostly from two LLM reasoning papers", days: 0, linkedin: true },
  { name: "Oliver Brennan", country: "AU", tier: "A", seniority: "mid", inst: "University of Sydney", h: 18, cites: 3900, lastYr: 1250, works: 46, since: 2014, local: 31, llm: 6, venue: 12, led: 19, topics: ["Reinforcement Learning in Robotics", "Robot Manipulation and Learning", "Domain Adaptation and Few-Shot Learning"], startups: ["Kestrel Robotics"], reason: "A new company, Kestrel Robotics, appears on his latest paper", days: 0 },
  { name: "Arjun Ramasamy", country: "SG", tier: "I", seniority: "mid", inst: "Sea AI Lab", lab: "Sea AI Lab", latest: ["Sea AI Lab", "Google DeepMind"], h: 21, cites: 5200, lastYr: 1900, works: 52, since: 2013, local: 18, llm: 12, venue: 11, led: 10, topics: ["Topic Modeling", "Multimodal Machine Learning Applications", "Adversarial Robustness in Machine Learning"], bigCos: ["Google DeepMind"], reason: "Moved from Google DeepMind to Sea AI Lab in Singapore", days: 1, linkedin: true },
  { name: "Chloe Nguyen", country: "AU", tier: "B", seniority: "early", inst: "Monash University", h: 7, cites: 690, lastYr: 410, works: 15, since: 2021, local: 12, llm: 3, venue: 5, led: 9, topics: ["Medical Image Segmentation Techniques", "AI in cancer detection", "Radiomics and Machine Learning in Medical Imaging"], reason: "First-author paper accepted at MICCAI, fast-rising early-career researcher", days: 1 },
  { name: "Jun Hao Lim", country: "SG", tier: "A", seniority: "mid", inst: "Nanyang Technological University", h: 24, cites: 6100, lastYr: 2100, works: 61, since: 2012, local: 44, llm: 14, venue: 19, led: 22, topics: ["Generative Adversarial Networks and Image Synthesis", "Advanced Vision and Imaging", "Multimodal Machine Learning Applications"], startups: ["Lumen Vision"], reason: "Lumen Vision, a company not seen before, listed on three recent papers", days: 2, linkedin: true },
  { name: "Isla McKenzie", country: "AU", tier: "G", seniority: "mid", inst: "CSIRO", lab: "CSIRO Data61", h: 16, cites: 2300, lastYr: 640, works: 39, since: 2013, local: 33, llm: 2, venue: 7, led: 15, topics: ["Privacy-Preserving Technologies in Data", "Cryptography and Data Security", "Federated Learning"], reason: "Leading a new privacy-preserving ML group at Data61", days: 2 },
  { name: "Priya Natarajan", country: "SG", tier: "B", seniority: "early", inst: "Singapore University of Technology and Design", h: 6, cites: 420, lastYr: 300, works: 12, since: 2021, local: 10, llm: 7, venue: 4, led: 7, topics: ["Speech Recognition and Synthesis", "Natural Language Processing Techniques", "Music and Audio Processing"], reason: "Speech-LLM paper picked up 250+ citations in under a year", days: 3 },
  { name: "Sam Patel", country: "AU", tier: "A", seniority: "senior", inst: "University of Melbourne", h: 34, cites: 9800, lastYr: 2400, works: 88, since: 2007, local: 52, llm: 10, venue: 23, led: 41, topics: ["Topic Modeling", "Natural Language Processing Techniques", "Text Readability and Simplification"], bigCos: ["Amazon"], reason: "Returned to Australia from Amazon Science, now at Melbourne", days: 3, linkedin: true },
  { name: "Kai Xiang Ong", country: "SG", tier: "I", seniority: "early", inst: "ByteDance", lab: "ByteDance Research", latest: ["ByteDance Research"], h: 8, cites: 1100, lastYr: 760, works: 17, since: 2020, local: 11, llm: 10, venue: 6, led: 6, topics: ["Topic Modeling", "Recommender Systems and Techniques", "Advanced Neural Network Applications"], bigCos: ["ByteDance"], reason: "Rising quickly at ByteDance Research Singapore, mostly LLM work", days: 4 },
  { name: "Tom Gallagher", country: "AU", tier: "B", seniority: "mid", inst: "University of Adelaide", lab: "Australian Institute for Machine Learning", h: 14, cites: 1900, lastYr: 520, works: 34, since: 2015, local: 27, llm: 1, venue: 9, led: 16, topics: ["Advanced Vision and Imaging", "3D Shape Modeling and Analysis", "Robotics and Sensor-Based Localization"], startups: ["Fathom Spatial"], reason: "Fathom Spatial, a possible startup, appears on his latest papers", days: 5 },
  { name: "Mei Xin Chua", country: "SG", tier: "G", seniority: "mid", inst: "A*STAR", lab: "Institute for Infocomm Research", h: 15, cites: 2100, lastYr: 590, works: 40, since: 2013, local: 36, llm: 8, venue: 8, led: 14, topics: ["Natural Language Processing Techniques", "Biomedical Text Mining and Ontologies", "Topic Modeling"], reason: "Building a clinical LLM benchmark for Southeast Asian languages", days: 6 },
  { name: "Ananya Iyer", country: "AU", tier: "B", seniority: "early", inst: "UNSW Sydney", h: 8, cites: 760, lastYr: 480, works: 18, since: 2020, local: 13, llm: 5, venue: 6, led: 10, topics: ["Adversarial Robustness in Machine Learning", "Explainable Artificial Intelligence (XAI)", "Anomaly Detection Techniques and Applications"], reason: "Best paper award at a top AI safety workshop", days: 7 },
  { name: "Darren Teo", country: "SG", tier: "L", seniority: "senior", inst: "Singapore Management University", h: 42, cites: 11800, lastYr: 2600, works: 140, since: 2004, local: 96, llm: 15, venue: 31, led: 72, topics: ["Recommender Systems and Techniques", "Topic Modeling", "Software Engineering Research"], startups: ["Tessellate AI"], reason: "Tessellate AI listed alongside SMU on his group's last four papers", days: 8, linkedin: true },
  { name: "Lachlan Ward", country: "AU", tier: "I", seniority: "mid", inst: "Canva", lab: "Canva Research", latest: ["Canva"], h: 12, cites: 1600, lastYr: 700, works: 25, since: 2016, local: 9, llm: 4, venue: 5, led: 6, topics: ["Generative Adversarial Networks and Image Synthesis", "Multimodal Machine Learning Applications", "Computer Graphics and Visualization Techniques"], bigCos: ["Canva"], reason: "Left academia for Canva's research team in Sydney", days: 9 },
  { name: "Hui Shan Goh", country: "SG", tier: "B", seniority: "early", inst: "National University of Singapore", h: 5, cites: 380, lastYr: 290, works: 10, since: 2022, local: 9, llm: 6, venue: 4, led: 6, topics: ["Reinforcement Learning in Robotics", "Topic Modeling", "Robot Manipulation and Learning"], reason: "Early-career roboticist with two top-venue papers this year", days: 11 },
  { name: "Grace Zhou", country: "AU", tier: "A", seniority: "mid", inst: "Australian National University", h: 22, cites: 4700, lastYr: 1500, works: 50, since: 2012, local: 38, llm: 9, venue: 16, led: 24, topics: ["Domain Adaptation and Few-Shot Learning", "Advanced Neural Network Applications", "Machine Learning and Algorithms"], reason: "h-index up 4 this year, now among ANU's most-cited ML researchers", days: 13 },
  { name: "Siew Mei Tan", country: "SG", tier: "B", seniority: "mid", inst: "Nanyang Technological University", h: 13, cites: 1700, lastYr: 560, works: 29, since: 2016, local: 25, llm: 3, venue: 7, led: 13, topics: ["Time Series Analysis and Forecasting", "Stock Market Forecasting Methods", "Anomaly Detection Techniques and Applications"], startups: ["Quanta Ledger"], reason: "Quanta Ledger, a possible fintech startup, appears on two recent papers", days: 16 },
  { name: "Ben Kowalski", country: "AU", tier: "G", seniority: "senior", inst: "Defence Science and Technology Group", h: 27, cites: 4100, lastYr: 690, works: 77, since: 2005, local: 61, llm: 2, venue: 9, led: 33, topics: ["Robotics and Sensor-Based Localization", "Distributed Control Multi-Agent Systems", "UAV Applications and Optimization"], reason: "Moved from DSTG into a new autonomy program at the University of Queensland", days: 20 },
];

/** `n` days before now (and a couple of hours back), so sample dates stay relative to when the page is opened. */
function daysAgo(n: number) {
  return new Date(Date.now() - (n * 24 + 2) * 3_600_000).toISOString();
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");

export const CANDIDATES: Candidate[] = SEEDS.map((s, i) => ({
  author_id: `evt-${String(i + 1).padStart(3, "0")}-${slug(s.name)}`,
  country: s.country,
  lane: "",
  tier: s.tier,
  rank: 0,
  name: s.name,
  openalex_url: null,
  orcid: null,
  seniority: s.seniority,
  lab: s.lab ?? null,
  current_country: null,
  last_known_institutions: s.latest ?? [s.inst],
  local_institutions: [s.inst],
  context_tags: s.llm >= 5 ? ["llm_focus"] : [],
  startups: s.startups ?? [],
  big_cos: s.bigCos ?? [],
  local_papers: s.local,
  local_llm_papers: s.llm,
  local_top_venue_papers: s.venue,
  first_or_last_author: s.led,
  h_index: s.h,
  cited_by_count: s.cites,
  citations_last_year: s.lastYr,
  works_count: s.works,
  first_pub_year_seen: s.since,
  top_topics: s.topics,
  check_profile: false,
  possible_duplicate: false,
  linkedin_url: s.linkedin ? `https://www.linkedin.com/in/${slug(s.name)}` : null,
  x_handle: null,
  github_url: null,
  match_confidence: s.linkedin ? "high" : null,
  notes: null,
  source: "evertrace",
  reason: s.reason,
  surfaced_at: daysAgo(s.days),
}));

/** A tracked candidate as a watchlist row. */
export const asTracked = (c: Candidate, at: string): Researcher => ({ ...c, tracked_at: at, added_on: at });
