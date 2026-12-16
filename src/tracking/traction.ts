/**
 * Traction: people and companies we've passed on or track, re-watched for changes.
 * SAMPLE DATA copied from the live FirstSignal Traction screens for the prototype.
 * Text that is cut off on screen there has been completed here.
 */

export interface TractionPerson {
  id: string;
  name: string;
  headline: string;
  /** Signal score shown on the avatar; null when the person has no score. */
  score: number | null;
  /** Show a photo (true) or initials. */
  photo: boolean;
  location: string;
  highlights: string[];
  changeOn: string;
  lastWatched: string;
  addedOn: string;
  addedBy: string | null;
  isSignal: boolean;
  active: boolean;
}

export interface TractionCompany {
  id: string;
  name: string;
  domain: string | null;
  description: string;
  socials: ("web" | "linkedin" | "x" | "instagram" | "facebook")[];
  location: string | null;
  highlights: string[];
  signalDate: string | null;
  watchedOn: string;
  addedOn: string;
  addedBy: string | null;
  active: boolean;
}

const p = (id: string, name: string, headline: string, score: number | null, location: string, highlight: string, changeOn: string, lastWatched: string, addedOn: string, addedBy: string | null, extra: Partial<TractionPerson> = {}): TractionPerson => ({
  id,
  name,
  headline,
  score,
  photo: true,
  location,
  highlights: [highlight],
  changeOn,
  lastWatched,
  addedOn,
  addedBy,
  isSignal: false,
  active: true,
  ...extra,
});

export const PASSED_SIGNALS: TractionPerson[] = [
  p("ps-ken-h", "Ken H.", "Principal, Agentic AI Data Engineering", 71, "New Zealand", "Started working at Serko", "Dec 15, 2026", "Dec 15, 2026", "Mar 30, 2026", "Raynard Lao"),
  p("ps-remy-tucker", "Remy Tucker", "Founder & CEO @ ON THE HOUSE | Hospitality", 64, "Australia", "Started a new company", "Dec 15, 2026", "Dec 15, 2026", "Feb 26, 2026", "Raynard Lao"),
  p("ps-anirudh-krishnan", "Anirudh Krishnan", "Open for a tech start-up, pls ping. Backend engineer", null, "Greater Bengaluru Area", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "Dec 17, 2025", null, { photo: false }),
  p("ps-brett-robson", "Brett Robson", "Director of Core IT at Canva", 73, "Australia", "Started working at Canva", "Dec 15, 2026", "Dec 15, 2026", "Dec 17, 2025", "Alex Rankin"),
  p("ps-joel-van-veluwen", "Joel Van Veluwen", "Cofounder, Hurdle | Get more out of your team", 48, "Australia", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "Jul 20, 2026", "Raynard Lao"),
  p("ps-kevin-wu-won", "Kevin Wu Won", "Software Engineer, indie hacker, founder", 41, "Greater Sydney Area", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "Dec 17, 2025", "Alex Rankin"),
  p("ps-lachlan-ho", "Lachlan Ho", "Forward Deployed AI Engineer @ BCG X", 59, "Australia", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "Mar 05, 2026", "Alex Rankin"),
  p("ps-nikhil-mandhani", "Nikhil Mandhani", "Curious & Competitive", 70, "India", "Left the previous job", "Dec 15, 2026", "Dec 15, 2026", "May 06, 2026", "Raynard Lao", { isSignal: true }),
  p("ps-abhishek-sehgal", "Abhishek Sehgal", "AI - Building the future of Construction", 79, "Australia", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "May 16, 2026", "Alex Rankin"),
  p("ps-arbaaz-khan", "Arbaaz Khan", "Building in stealth", 87, "San Francisco Bay Area", "Updated profile", "Dec 15, 2026", "Dec 15, 2026", "Dec 17, 2025", "Hongfei Xia"),
];

export const TRACKED_PEOPLE: TractionPerson[] = [
  p("tp-jonathan-low", "Jonathan Low", "Co-Founder @ Mistle | Open source contributor", 74, "Singapore", "Started a new company", "Dec 06, 2026", "Dec 06, 2026", "Dec 17, 2025", "Rajesh Mishra", { photo: false, isSignal: true }),
  p("tp-anshul-patel", "Anshul Patel", "Product & Growth @ Canva | B2B & B2C", null, "Greater Sydney Area", "Updated profile", "Dec 03, 2026", "Dec 03, 2026", "Dec 03, 2025", "Raynard Lao"),
  p("tp-grady-vincent", "Grady Vincent", "Building Things", 66, "Australia", "Started working at Lexin Systems", "Nov 30, 2026", "Nov 30, 2026", "Aug 12, 2026", "Arun Baburaj", { photo: false }),
  p("tp-anupam-pandey", "Anupam Pandey", "Founder & CEO, Ekamyth · Giving every team an AI analyst", 80, "Greater Seattle Area", "Started a new company", "Nov 28, 2026", "Nov 28, 2026", "Sep 25, 2026", "Arun Baburaj", { photo: false, isSignal: true }),
  p("tp-eric-zhou", "Eric Zhou", "Co-Founder & CEO @Kalibr | AirTree’s Explorer", 64, "United Kingdom", "Started a new company", "Nov 23, 2026", "Nov 23, 2026", "Apr 06, 2026", "Alex Rankin", { photo: false, isSignal: true }),
  p("tp-lucieran-raven", "Lucieran Raven", "Co-Founder, TRIBE || B.S. in Computer Science", null, "Greater Kuala Lumpur", "Updated profile", "Nov 18, 2026", "Nov 18, 2026", "Sep 25, 2026", "Arun Baburaj", { photo: false }),
  p("tp-saurav-panda", "Saurav Panda", "Member of Technical Staff at Replit", null, "United States", "Started working at Replit", "Nov 16, 2026", "Nov 16, 2026", "Sep 25, 2026", "Arun Baburaj", { photo: false }),
  p("tp-antoine-n", "Antoine N.", "Robot brains in the cloud @ DSL (YC W25)", 63, "San Francisco Bay Area", "Updated profile", "Oct 20, 2026", "Dec 06, 2026", "Jan 07, 2026", "Alex Rankin", { photo: false }),
  p("tp-sankeerth-rao-karingula", "Sankeerth Rao Karingula", "Founder & CEO, Agentin AI (YC) - Former engineer", 72, "United States", "Updated profile", "Oct 19, 2026", "Dec 04, 2026", "Aug 11, 2026", "Rajesh Mishra", { photo: false }),
];

const c = (id: string, name: string, domain: string | null, description: string, socials: TractionCompany["socials"], location: string | null, highlights: string[], signalDate: string | null, watchedOn: string, addedOn: string, addedBy: string | null): TractionCompany => ({
  id,
  name,
  domain,
  description,
  socials,
  location,
  highlights,
  signalDate,
  watchedOn,
  addedOn,
  addedBy,
  active: true,
});

export const PASSED_DEALS: TractionCompany[] = [
  c("pd-rippling", "Rippling", "rippling.com", "Rippling provides a unified workforce platform for HR, IT and finance", ["web", "linkedin", "x", "instagram", "facebook"], "North America", ["16.82% Web Traffic Momentum"], "Dec 15, 2026", "Dec 15, 2026", "Dec 15, 2026", "Joshua Lim"),
  c("pd-science-works", "Science Works", null, "Science Works accelerates lab research with AI", ["web", "linkedin"], "Europe", ["300.0% Headcount Momentum"], "Dec 14, 2026", "Dec 14, 2026", "Dec 14, 2026", "Alex Rankin"),
  c("pd-x-ai", "x.ai", "x.ai", "xAI builds AI models and products", ["web", "linkedin", "x"], "North America", ["220.5% App Downloads Surge", "14.73% App Reviews Surge"], "Dec 13, 2026", "Dec 14, 2026", "Dec 13, 2026", "Alex Rankin"),
  c("pd-deepmind", "deepmind.google", "deepmind.google", "Google DeepMind builds AI systems for science and products", ["web", "linkedin", "x", "instagram"], "Europe", ["-34.93% Web Traffic Decline"], "Dec 12, 2026", "Dec 13, 2026", "Dec 12, 2026", "Alex Rankin"),
  c("pd-pdax", "PDAX", "pdax.ph", "PDAX is a Philippine crypto and digital asset exchange", ["web", "linkedin", "x", "instagram", "facebook"], "Asia", ["-64.96% App Downloads Decline"], "Dec 10, 2026", "Dec 10, 2026", "Dec 10, 2026", "Raynard Lao"),
  c("pd-treg", "Treg.to", "treg.to", "Treg.to connects agents to data and tools", ["web", "linkedin", "x"], null, ["776.19% Social Followers Surge"], "Dec 08, 2026", "Dec 09, 2026", "Dec 08, 2026", "Raynard Lao"),
  c("pd-hyperlocalise", "Hyperlocalise", null, "Hyperlocalise automates localisation for product teams", ["web", "linkedin"], "Oceania", ["200.0% Headcount Momentum"], "Dec 07, 2026", "Dec 07, 2026", "Dec 07, 2026", "Raynard Lao"),
  c("pd-kira", "Kira Accounting", null, "Monash University Malaysia spin-out automating accounting", ["web", "linkedin", "x", "facebook"], "Asia", ["37.94% Web Traffic Momentum"], "Dec 05, 2026", "Dec 06, 2026", "Dec 05, 2026", "Hongfei Xia"),
  c("pd-spira", "Spira AI", null, "Spira AI runs autonomous operations for field teams", ["web", "linkedin"], "North America", ["100.0% Headcount Momentum"], "Dec 03, 2026", "Dec 03, 2026", "Aug 17, 2026", "Alex Rankin"),
  c("pd-neocognition", "NeoCognition", null, "NeoCognition builds learning agents", ["web", "linkedin", "x"], "North America", ["41.67% Headcount Momentum"], "Dec 03, 2026", "Dec 03, 2026", "Jul 24, 2026", "Hongfei Xia"),
];

export const TRACKED_COMPANIES: TractionCompany[] = [
  c("tc-bzr", "BZR INVEST", null, "BZR Invest develops new investment products", ["web", "linkedin", "facebook"], "Europe", [], null, "Dec 03, 2026", "Apr 23, 2026", "Nikunj Bharat"),
];

export const PORTFOLIO_COMPANIES: TractionCompany[] = [
  c("pc-fluent", "Fluent Commerce", "fluentcommerce.com", "Fluent Commerce provides distributed order management", ["web", "linkedin", "x"], "Oceania", ["-65.07% Web Traffic Downturn"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-vinomofo", "Vinomofo", "vinomofo.com", "Vinomofo sells curated wine online", ["web", "linkedin", "x", "facebook"], "Oceania", ["-10.0% Headcount Decline"], "Dec 03, 2026", "Dec 03, 2026", "Mar 27, 2026", null),
  c("pc-tazapay", "Tazapay", "tazapay.com", "Tazapay enables businesses to accept cross-border payments", ["web", "linkedin", "x", "facebook"], "Asia", ["22.65% Web Traffic Momentum"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-lexer", "Lexer", "lexer.io", "Lexer unifies retail customer data", ["web", "linkedin", "x", "facebook"], "Oceania", ["-26.48% Web Traffic Dip in November"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-cyble", "Cyble", "cyble.com", "Cyble provides AI cyber threat intelligence", ["web", "linkedin", "x", "facebook"], "North America", ["-10.76% Headcount Downturn", "-3.45% Headcount Dip in November"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-skedulo", "Skedulo", "skedulo.com", "Skedulo provides a mobile workforce management platform", ["web", "linkedin", "x", "facebook"], "North America", ["84.67% Web Traffic Scale-up", "160.04% Web Traffic Surge", "12.5% Headcount Momentum"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-akulaku", "Akulaku Group", "akulaku.com", "Akulaku Group provides digital banking and consumer finance", ["web", "linkedin", "x", "instagram", "facebook"], "Asia", ["-31.71% Web Traffic Downturn", "-33.88% Web Traffic Dip in November", "-5.2% Headcount Dip"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
  c("pc-mekari", "Mekari Desty", "desty.app", "Desty is a link-in-bio and online store builder", ["web", "linkedin", "x", "facebook"], "Asia", ["6.35% Headcount Surge in November", "-23.31% Web Traffic Dip in November"], "Dec 03, 2026", "Dec 03, 2026", "Apr 05, 2026", null),
  c("pc-standard-metrics", "Standard Metrics", "standardmetrics.io", "Standard Metrics automates portfolio data collection", ["web", "linkedin", "x"], "North America", ["-56.34% Web Traffic Dip in November"], "Dec 03, 2026", "Dec 03, 2026", "Nov 19, 2025", null),
];
