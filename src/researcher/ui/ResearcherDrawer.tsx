import { AlertTriangle, Radio, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { COUNTRY_LABEL, type Researcher } from "../types";
import { compact, isMatched, rankLabel } from "../view";
import { InitialsAvatar, ProfileLinks, TopicChip } from "./bits";
import { LatestPapers } from "./LatestPapers";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-gray-100 py-5 dark:border-neutral-800">
      <h3 className="mb-3 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-neutral-400">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <dt className="text-xs text-gray-500 dark:text-neutral-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-800 dark:text-neutral-100">{items.join(" · ")}</dd>
    </div>
  );
}

const countryName = (c: string) => (c === "SG" || c === "AU" ? COUNTRY_LABEL[c] : c);

export function ResearcherDrawer({ r, onClose, extra }: { r: Researcher; onClose: () => void; extra?: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  // Slide in after the first paint, and slide out before unmounting.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  const close = useCallback(() => {
    setShown(false);
    setTimeout(onClose, 220);
  }, [onClose]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [r.author_id]);

  const stats: [string, number | null, boolean?][] = [
    ["Local papers", r.local_papers],
    ["LLM papers", r.local_llm_papers],
    ["Top-venue papers", r.local_top_venue_papers],
    ["Led or supervised", r.first_or_last_author],
    ["h-index", r.h_index],
    ["Total citations", r.cited_by_count, true],
    ["Citations last year", r.citations_last_year, true],
    ["Publishing since", r.first_pub_year_seen],
  ];
  const hasWhere = r.local_institutions.length || r.last_known_institutions.length || r.lab;
  const flagged = r.check_profile || r.possible_duplicate;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${r.name} profile`}>
      <button
        type="button"
        aria-label="Close profile"
        onClick={close}
        className={`absolute inset-0 cursor-default bg-gray-950/20 transition-opacity duration-200 dark:bg-black/40 ${shown ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`relative flex h-full w-full max-w-[560px] flex-col bg-white shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none dark:bg-neutral-950 ${shown ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex shrink-0 justify-end px-4 pt-3">
          <button type="button" onClick={close} aria-label="Close" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
          {/* 7. Warning (shown first so it isn't missed) */}
          {flagged && (
            <div className="mb-4 flex gap-2.5 rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs text-gray-600 dark:bg-neutral-900 dark:text-neutral-300">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-gray-400" />
              <p>
                {r.check_profile && "This profile may combine several people (very high paper count or h-index). "}
                {r.possible_duplicate && "Another row looks like the same person under a different ID. "}
                Check before reaching out.
              </p>
            </div>
          )}

          {/* 1. Header */}
          <div className="flex items-start gap-4 pb-5">
            <InitialsAvatar r={r} size={52} />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold tracking-tight text-gray-950 dark:text-neutral-50">{r.name}</h2>
              <p className="text-sm text-gray-500 dark:text-neutral-400">
                {r.seniority && <span>{r.seniority[0].toUpperCase() + r.seniority.slice(1)} career · </span>}
                {rankLabel(r)}
              </p>
              <div className="mt-3">
                <ProfileLinks r={r} />
              </div>
            </div>
          </div>

          {extra}

          {/* Latest papers: what they're working on now (needs an OpenAlex profile) */}
          {r.openalex_url && (
            <Section title="Latest papers">
              <LatestPapers authorId={r.author_id} openalexUrl={r.openalex_url} />
            </Section>
          )}

          {/* 2. Where they are */}
          {hasWhere ? (
            <Section title="Where they are">
              <dl className="space-y-3">
                {r.lab && <Field label="Lab" items={[r.lab]} />}
                <Field label={`Local institutions (${countryName(r.country)})`} items={r.local_institutions} />
                <Field label="Latest institutions" items={r.last_known_institutions} />
              </dl>
              {r.current_country && <p className="mt-3 text-xs text-gray-400">OpenAlex currently places them in {countryName(r.current_country)}. This can lag 6 to 12 months.</p>}
            </Section>
          ) : null}

          {/* 3. Research */}
          <Section title="Research">
            {r.top_topics.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {r.top_topics.map((t) => (
                  <TopicChip key={t}>{t}</TopicChip>
                ))}
              </div>
            )}
            <dl className="grid grid-cols-4 gap-2">
              {stats.map(([label, value, short]) => (
                <div key={label} className="rounded-xl border border-gray-100 px-3 py-2 dark:border-neutral-800">
                  <dt className="text-[11px] leading-tight text-gray-500 dark:text-neutral-400">{label}</dt>
                  <dd className="mt-1 text-base font-semibold text-gray-950 tabular-nums dark:text-neutral-50" title={value !== null ? value.toLocaleString("en-US") : undefined}>
                    {value === null ? <span className="text-gray-300 dark:text-neutral-600">–</span> : short ? compact(value) : value}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          {/* 4. Companies on their papers */}
          {(r.startups.length > 0 || r.big_cos.length > 0) && (
            <Section title="Companies on their papers">
              <div className="space-y-3">
                {r.startups.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs text-gray-500 dark:text-neutral-400">Possible startup</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {r.startups.map((s) => (
                        <li key={s} className="rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-medium text-amber-900 ring-1 ring-amber-200 ring-inset dark:bg-amber-500/15 dark:text-amber-100 dark:ring-amber-500/30">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {r.big_cos.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs text-gray-500 dark:text-neutral-400">Industry</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {r.big_cos.map((s) => (
                        <li key={s} className="rounded-lg bg-gray-100 px-2.5 py-1 text-sm text-gray-700 dark:bg-neutral-800 dark:text-neutral-200">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* 5. Investor tracking */}
          <Section title="Investor tracking">
            {isMatched(r) ? (
              <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                <Radio className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">Daily investor-connection check: on</p>
                  {r.match_confidence && <p className="mt-0.5 text-xs opacity-80">Match confidence: {r.match_confidence}</p>}
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-600 dark:bg-neutral-900 dark:text-neutral-300">Not matched to LinkedIn or X yet. Tracking starts once matched.</p>
            )}
          </Section>

          {/* 6. Notes */}
          {r.notes && (
            <Section title="Notes">
              <p className="text-sm whitespace-pre-wrap text-gray-700 dark:text-neutral-200">{r.notes}</p>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
