/**
 * The Tracking model: everything is a tracked entity plus events.
 *
 * A tracked person has one or both roles:
 *   - talent: people we want to catch making a move (Scout, Traction people, passed signals).
 *     We watch their profile.
 *   - network: people whose attention we borrow (investors, operators, angels). We watch who they
 *     follow and engage with.
 * Companies carry tags and produce metric events. Importance, Second Look, Converging and roll-ups
 * are never stored: selectors.ts derives them from these raw records.
 */

export type Role = "talent" | "network";

export type SourceType = "passed" | "scout_list" | "sales_nav" | "crosshair" | "manual" | "firm";

export interface Source {
  type: SourceType;
  label: string;
}

export interface Watch {
  moves: boolean;
  engagement: boolean;
  follows: boolean;
}

export interface TrackedPerson {
  id: string;
  name: string;
  headline: string;
  location: string;
  country: string;
  linkedinUrl?: string;
  xHandle?: string;
  roles: Role[];
  watch: Watch;
  source: Source;
  owner: string;
  addedOn: string;
  /** For investors tracked via Investor Tracking. */
  firmId?: string;
  /** Investor Tracking's investor id, for investors. */
  investorId?: string;
  /** "operator" or "angel" for non-investor network people. */
  networkKind?: "investor" | "operator" | "angel";
  inFirstSignal: boolean;
  /** The FirstSignal (Watson seed) person this is, when there is one. */
  fsPersonId?: string;
  signalScore?: number;
  passed?: { by: string; on: string; signalType: string };
}

/** A profile as it read at one moment, for the What changed diff. */
export interface ProfileSnapshot {
  headline: string;
  company: string;
  title: string;
  location: string;
  about: string;
  website: string;
}

export const SNAPSHOT_FIELDS: { key: keyof ProfileSnapshot; label: string }[] = [
  { key: "headline", label: "Headline" },
  { key: "title", label: "Title" },
  { key: "company", label: "Company" },
  { key: "location", label: "Location" },
  { key: "about", label: "About" },
  { key: "website", label: "Website" },
];

export type MoveSubtype = "started_company" | "stealth_or_exploring" | "left_job" | "new_job" | "title_change" | "profile_edit";

/** Whoever or whatever a Network person engaged with or followed. */
export interface EventTarget {
  kind: "person" | "company";
  name: string;
  headline: string;
  /** Stable key, so the same target is recognised across channels (X and LinkedIn). */
  key: string;
  /** The FirstSignal person, when the target is one. */
  fsPersonId?: string;
  inFirstSignal: boolean;
  isFounder: boolean;
}

export type TrackingEvent =
  | {
      id: string;
      type: "move";
      subtype: MoveSubtype;
      personId: string;
      occurredAt: string;
      summary: string;
      detail: { before: ProfileSnapshot; after: ProfileSnapshot; company?: string };
    }
  | {
      id: string;
      type: "engagement";
      personId: string;
      occurredAt: string;
      summary: string;
      detail: { target: EventTarget; kind: "like" | "reaction" | "comment" | "share"; postUrl: string; postSnippet: string };
    }
  | {
      id: string;
      type: "follow";
      personId: string;
      occurredAt: string;
      summary: string;
      detail: { target: EventTarget };
    }
  | {
      id: string;
      type: "company_metric";
      companyId: string;
      occurredAt: string;
      summary: string;
      detail: { metric: CompanyMetric; deltaPct: number; windowMonths: 3 | 6 | 12 };
    };

export type CompanyMetric = "headcount" | "web traffic" | "app downloads" | "social followers" | "GitHub stars";

export type CompanyTag = "tracked" | "passed" | "portfolio" | "oss";

export interface TrackedCompany {
  id: string;
  name: string;
  oneLiner: string;
  tag: CompanyTag;
  location: string;
  owner: string;
  signalDate: string;
  oss?: { repo: string; stars: number; forks: number };
}

export interface TrackingSource {
  id: string;
  type: SourceType;
  label: string;
  owner: string;
  /** Rules (auto-track passed signals) read differently from lists. */
  isRule?: boolean;
  createdOn: string;
}

export type Importance = "high" | "medium" | "low";
