import raw from "../data/researchers.csv?raw";
import { TIERS, type Country, type Researcher, type Seniority, type Tier } from "./types";

/** Minimal RFC 4180 parser: quoted fields, escaped quotes ("") and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

const text = (v: string | undefined) => {
  const t = (v ?? "").trim();
  return t ? t : null;
};
const num = (v: string | undefined) => {
  const t = text(v);
  if (t === null) return null;
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
const list = (v: string | undefined, sep: string) =>
  (v ?? "")
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);
/** Accepts a full URL, "github.com/x" or a bare handle. */
const githubUrl = (v: string | null) => (!v ? null : /^https?:\/\//.test(v) ? v : `https://github.com/${v.replace(/^(github\.com\/|@)/, "")}`);
const bool = (v: string | undefined) => /^true$/i.test((v ?? "").trim());

/** Parse the researcher CSV into typed rows. Rows without an author_id or name are skipped. */
export function loadResearchers(csv: string = raw): Researcher[] {
  const [header, ...body] = parseCsv(csv);
  if (!header) return [];
  const idx = new Map(header.map((h, i) => [h.trim(), i]));
  const get = (row: string[], key: string) => {
    const i = idx.get(key);
    return i === undefined ? undefined : row[i];
  };
  const seen = new Set<string>();
  const out: Researcher[] = [];
  for (const row of body) {
    const author_id = text(get(row, "author_id"));
    // A broken character in the source (e.g. "J.�Y.") is almost always a lost hyphen.
    const name = text(get(row, "name"))?.replace(/\uFFFD/g, "-") ?? null;
    if (!author_id || !name || seen.has(author_id)) continue;
    seen.add(author_id);
    const tier = (text(get(row, "tier")) ?? "B").toUpperCase() as Tier;
    const country = (text(get(row, "country")) ?? "").toUpperCase() as Country;
    const seniority = text(get(row, "seniority"))?.toLowerCase();
    out.push({
      author_id,
      name,
      country: /^[A-Z]{2}$/.test(country) ? country : "SG",
      lane: text(get(row, "lane")) ?? "",
      tier: TIERS.includes(tier) ? tier : "B",
      rank: num(get(row, "rank")) ?? 9999,
      openalex_url: text(get(row, "openalex_url")),
      orcid: text(get(row, "orcid")),
      seniority: seniority === "early" || seniority === "mid" || seniority === "senior" ? (seniority as Seniority) : null,
      // Some labs come as "Name; Name (Country)": keep the first.
      lab: list(get(row, "lab"), ";")[0] ?? null,
      current_country: text(get(row, "current_country")),
      last_known_institutions: list(get(row, "last_known_institutions"), ";"),
      local_institutions: list(get(row, "local_institutions"), ";"),
      context_tags: list(get(row, "context_tags"), ","),
      startups: list(get(row, "startups"), ";"),
      big_cos: list(get(row, "big_cos"), ";"),
      local_papers: num(get(row, "local_papers")),
      local_llm_papers: num(get(row, "local_llm_papers")),
      local_top_venue_papers: num(get(row, "local_top_venue_papers")),
      first_or_last_author: num(get(row, "first_or_last_author")),
      h_index: num(get(row, "h_index")),
      cited_by_count: num(get(row, "cited_by_count")),
      citations_last_year: num(get(row, "citations_last_year")),
      works_count: num(get(row, "works_count")),
      first_pub_year_seen: num(get(row, "first_pub_year_seen")),
      top_topics: list(get(row, "top_topics"), ";"),
      check_profile: bool(get(row, "check_profile")),
      possible_duplicate: bool(get(row, "possible_duplicate")),
      linkedin_url: text(get(row, "linkedin_url")),
      x_handle: text(get(row, "x_handle")),
      github_url: githubUrl(text(get(row, "github_url")) ?? text(get(row, "github"))),
      match_confidence: text(get(row, "match_confidence")),
      notes: text(get(row, "notes")),
      // Optional columns; when missing, the shell fills in the list's import date.
      added_on: text(get(row, "added_on")) ?? undefined,
      updated_on: text(get(row, "updated_on")) ?? undefined,
    });
  }
  return out;
}

export const RESEARCHERS: Researcher[] = loadResearchers();

/** When the ranked list was loaded into FirstSignal: its "Added" date unless the CSV has an added_on column. */
export const LIST_IMPORTED_ON = "2026-12-08T11:50:00.000Z";
