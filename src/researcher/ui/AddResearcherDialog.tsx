import { ArrowLeft, Check, Loader2, PencilLine, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { searchAuthors, type AuthorHit } from "../authorSearch";
import type { Candidate } from "../evertrace";
import { countryFlag, countryLabel, type Seniority } from "../types";
import { compact } from "../view";
import { InstitutionLogo, TopicChip } from "./bits";

/** Countries offered for a hand-added researcher, on top of any already in the data. */
const DEFAULT_COUNTRIES = ["SG", "AU", "NZ", "ID", "MY", "TH", "VN", "PH", "IN", "JP", "KR", "HK", "TW", "CN", "US", "GB"];

export type Existing = { where: "watchlist" | "discover"; name: string };

const input =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

function Label({ text, required, children }: { text: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-neutral-300">
        {text}
        {required && <span className="text-gray-400"> *</span>}
      </span>
      {children}
    </label>
  );
}

/**
 * Add a researcher to Discover in two steps: find them on OpenAlex (or skip to typing them in),
 * then confirm the details and add them, optionally tracking them straight away.
 */
export function AddResearcherDialog({
  countries,
  existing,
  onAdd,
  onOpenExisting,
  onClose,
}: {
  countries: string[];
  existing: (id: string, name: string) => (Existing & { id: string }) | null;
  onAdd: (c: Candidate, track: boolean) => void;
  onOpenExisting: (id: string) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"search" | "form">("search");
  const [q, setQ] = useState("");
  const [state, setState] = useState<{ status: "idle" | "loading" | "error" } | { status: "ready"; hits: AuthorHit[] }>({ status: "idle" });
  const [active, setActive] = useState(0);
  const [hit, setHit] = useState<AuthorHit | null>(null);
  const [form, setForm] = useState({ name: "", institution: "", country: "", seniority: "" as Seniority | "", linkedin: "", note: "" });
  const searchRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const countryOptions = useMemo(() => {
    const all = [...new Set([...countries, ...DEFAULT_COUNTRIES, ...(form.country ? [form.country] : [])])];
    return all.sort((a, b) => countryLabel(a).localeCompare(countryLabel(b)));
  }, [countries, form.country]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    (step === "search" ? searchRef : nameRef).current?.focus();
  }, [step]);

  // Search OpenAlex as they type (debounced).
  const term = q.trim();
  const isLink = /\d{4}-\d{4}-\d{4}-\d{3}[\dX]|A\d{6,}/i.test(term);
  useEffect(() => {
    if (term.length < 3 && !isLink) {
      setState({ status: "idle" });
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setState({ status: "loading" });
      searchAuthors(term, ctrl.signal)
        .then((hits) => {
          setState({ status: "ready", hits });
          setActive(0);
        })
        .catch((e) => !ctrl.signal.aborted && e?.name !== "AbortError" && setState({ status: "error" }));
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term, isLink]);

  const hits = state.status === "ready" ? state.hits : [];

  function pick(h: AuthorHit) {
    const dup = existing(h.id, h.name);
    if (dup && dup.id === h.id) {
      onOpenExisting(dup.id);
      return;
    }
    setHit(h);
    setForm((f) => ({ ...f, name: h.name, institution: h.institution ?? "", country: h.country ?? f.country }));
    setStep("form");
  }
  function byHand() {
    setHit(null);
    setForm((f) => ({ ...f, name: isLink ? f.name : term, institution: "", country: f.country }));
    setStep("form");
  }

  const ready = form.name.trim() && form.institution.trim() && form.country;
  const dupByName = step === "form" ? existing("", form.name.trim()) : null;

  function submit(track: boolean) {
    if (!ready) return;
    const now = new Date().toISOString();
    const inst = form.institution.trim();
    const linkedin = form.linkedin.trim();
    const c: Candidate = {
      author_id: hit?.id ?? `man-${Date.now().toString(36)}`,
      country: form.country,
      lane: "",
      tier: "B",
      rank: 0,
      name: form.name.trim(),
      openalex_url: hit ? `https://openalex.org/${hit.id}` : null,
      orcid: hit?.orcid ?? null,
      seniority: form.seniority || null,
      lab: null,
      current_country: null,
      last_known_institutions: [inst],
      local_institutions: [inst],
      context_tags: [],
      startups: [],
      big_cos: [],
      local_papers: null,
      local_llm_papers: null,
      local_top_venue_papers: null,
      first_or_last_author: null,
      h_index: hit?.hIndex ?? null,
      cited_by_count: hit?.citations ?? null,
      citations_last_year: hit?.citationsLastYear ?? null,
      works_count: hit?.works ?? null,
      first_pub_year_seen: hit?.firstYear ?? null,
      top_topics: hit?.topics ?? [],
      check_profile: false,
      possible_duplicate: false,
      linkedin_url: linkedin ? (/^https?:\/\//.test(linkedin) ? linkedin : `https://${linkedin}`) : null,
      x_handle: null,
      github_url: null,
      match_confidence: linkedin ? "added by hand" : null,
      notes: null,
      source: "manual",
      reason: form.note.trim() || "Added by you",
      surfaced_at: now,
      added_by: "You",
    };
    onAdd(c, track);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Add a researcher">
      <button type="button" aria-label="Close" onClick={onClose} className="fixed inset-0 cursor-default bg-gray-950/25 dark:bg-black/50" />
      <div className="rs-row-in relative w-full max-w-[560px] overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-neutral-950 dark:ring-1 dark:ring-neutral-800">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div>
            <h2 className="text-base font-semibold text-gray-950 dark:text-neutral-50">Add a researcher</h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">
              {step === "search" ? "Find them on OpenAlex and we’ll fill in the details." : "Check the details, then add them to Discover."}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "search" ? (
          <>
            <div className="px-5">
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                <input
                  ref={searchRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActive((i) => Math.min(i + 1, hits.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActive((i) => Math.max(i - 1, 0));
                    } else if (e.key === "Enter" && hits[active]) {
                      e.preventDefault();
                      pick(hits[active]);
                    }
                  }}
                  placeholder="Name, OpenAlex link or ORCID"
                  aria-label="Search OpenAlex"
                  className={`${input} rounded-xl py-2.5 pl-9`}
                />
                {state.status === "loading" && <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-gray-400" />}
              </label>
            </div>
            <div className="mt-3 max-h-[340px] min-h-[120px] overflow-y-auto border-t border-gray-100 dark:border-neutral-800">
              {state.status === "idle" && <p className="px-5 py-8 text-center text-sm text-gray-400">Type at least 3 letters of their name.</p>}
              {state.status === "loading" && !hits.length && (
                <div className="space-y-3 px-5 py-4" aria-busy="true">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-9 animate-pulse rounded-lg bg-gray-100 dark:bg-neutral-900" />
                  ))}
                </div>
              )}
              {state.status === "error" && <p className="px-5 py-8 text-center text-sm text-gray-500">Couldn’t reach OpenAlex right now. You can still add them by hand.</p>}
              {state.status === "ready" && !hits.length && <p className="px-5 py-8 text-center text-sm text-gray-500">No one on OpenAlex matches “{term}”.</p>}
              {hits.length > 0 && (
                <ul role="listbox" aria-label="Matches">
                  {hits.map((h, i) => {
                    const dup = existing(h.id, h.name);
                    const same = dup?.id === h.id;
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={i === active}
                          data-hit={h.id}
                          onMouseEnter={() => setActive(i)}
                          onClick={() => pick(h)}
                          className={`flex w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left ${i === active ? "bg-gray-50 dark:bg-neutral-900" : ""}`}
                        >
                          <InstitutionLogo name={h.institution} size={28} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{h.name}</span>
                            <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">
                              {[h.institution, h.country ? `${countryFlag(h.country)} ${countryLabel(h.country)}` : null].filter(Boolean).join(" · ") || "No institution listed"}
                            </span>
                          </span>
                          {same ? (
                            <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
                              {dup!.where === "watchlist" ? "In watchlist · View" : "In Discover · View"}
                            </span>
                          ) : (
                            <span className="shrink-0 text-right text-xs text-gray-500 tabular-nums dark:text-neutral-400">
                              h-index {h.hIndex ?? "–"}
                              <br />
                              {compact(h.works)} papers
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/40">
              <span className="text-xs text-gray-400">↑↓ to move · Enter to pick</span>
              <button type="button" onClick={byHand} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-neutral-200 dark:hover:bg-neutral-800">
                <PencilLine className="h-4 w-4" /> Not on OpenAlex? Add by hand
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit(true);
              }
            }}
          >
            <div className="space-y-3 px-5 pb-4">
              <button type="button" onClick={() => setStep("search")} className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100">
                <ArrowLeft className="h-3.5 w-3.5" /> Search again
              </button>

              {hit && (
                <div className="rounded-xl bg-gray-50 px-3.5 py-3 dark:bg-neutral-900">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" /> Filled in from OpenAlex
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-sm">
                    {(
                      [
                        ["h-index", hit.hIndex === null ? "–" : String(hit.hIndex)],
                        ["Cites last yr", compact(hit.citationsLastYear)],
                        ["Total cites", compact(hit.citations)],
                        ["Papers", compact(hit.works)],
                      ] as const
                    ).map(([l, v]) => (
                      <div key={l}>
                        <p className="font-semibold text-gray-950 tabular-nums dark:text-neutral-50">{v}</p>
                        <p className="text-[11px] text-gray-500 dark:text-neutral-400">{l}</p>
                      </div>
                    ))}
                  </div>
                  {hit.topics.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {hit.topics.slice(0, 3).map((t) => (
                        <TopicChip key={t} title={t}>
                          {t}
                        </TopicChip>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Label text="Name" required>
                  <input ref={nameRef} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
                </Label>
                <Label text="Institution" required>
                  <input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} placeholder="e.g. National University of Singapore" className={input} />
                </Label>
                <Label text="Country" required>
                  <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={`${input} cursor-pointer`}>
                    <option value="">Choose a country</option>
                    {countryOptions.map((c) => (
                      <option key={c} value={c}>
                        {countryFlag(c)} {countryLabel(c)}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label text="Career stage">
                  <select value={form.seniority} onChange={(e) => setForm({ ...form, seniority: e.target.value as Seniority | "" })} className={`${input} cursor-pointer`}>
                    <option value="">Not sure</option>
                    <option value="early">Early career</option>
                    <option value="mid">Mid career</option>
                    <option value="senior">Senior</option>
                  </select>
                </Label>
              </div>
              <Label text="LinkedIn">
                <input value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} placeholder="linkedin.com/in/…" className={input} />
              </Label>
              <Label text="Why are they interesting?">
                <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} placeholder="e.g. Met at NeurIPS, working on agents for logistics" className={`${input} resize-none`} />
              </Label>

              {dupByName && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                  Someone named {dupByName.name} is already in {dupByName.where === "watchlist" ? "your watchlist" : "Discover"}.{" "}
                  <button type="button" onClick={() => onOpenExisting(dupByName.id)} className="cursor-pointer font-medium underline">
                    View them
                  </button>
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/40">
              <button type="button" onClick={onClose} className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800">
                Cancel
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={() => submit(false)}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:border-gray-300 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              >
                Add to review
              </button>
              <button
                type="submit"
                disabled={!ready}
                title="⌘ Enter"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white"
              >
                <Plus className="h-4 w-4" /> Add and track
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
