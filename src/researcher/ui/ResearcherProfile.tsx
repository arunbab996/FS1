import { ArrowLeft, Check, Copy, ExternalLink, Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { initials, sourcerColor } from "../../utils/analystAvatar";
import { ME } from "../../trackingHub/data";
import { SIGNAL_LOOK, ago, flagOf, shortDate } from "../format";
import { outreachHook, type Heat, type HeatMap } from "../heat";
import { addNote, claim, ownerOf, setStage, stageOf, unclaim, useResearcherState } from "../store";
import { AFFILIATION_LABEL, FIRM_STAGE_LABEL, type Researcher } from "../types";
import { FieldChip, HeatBreakdown, HeatBadge, OwnerBadge, RAvatar, SocialLinks, StageSelect } from "./bits";

const fmt = (n: number) => n.toLocaleString("en-US");

function Section({ title, count, children, id }: { title: string; count?: number; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="border-t border-gray-100 py-5 dark:border-neutral-800">
      <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-neutral-400">
        {title}
        {count !== undefined && <span className="rounded-full bg-gray-100 px-1.5 text-[10px] font-medium text-gray-500 dark:bg-neutral-800 dark:text-neutral-400">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

interface ProfileProps {
  r: Researcher;
  heat: Heat;
  heats: HeatMap;
  byId: Map<string, Researcher>;
  now: number;
  focusNotes?: boolean;
  onOpenResearcher: (id: string) => void;
}

/** The seven profile sections, shared by the drawer and the full page. */
export function ProfileBody({ r, heat, heats, byId, now, focusNotes, onOpenResearcher, wide }: ProfileProps & { wide?: boolean }) {
  const s = useResearcherState();
  const owner = ownerOf(s, r.id);
  const stage = stageOf(s, r.id);
  const notes = s.notes[r.id] ?? [];
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const hook = outreachHook(r);
  const coauthors = r.coauthor_ids.map((id) => byId.get(id)).filter((x): x is Researcher => !!x);

  useEffect(() => {
    if (focusNotes) {
      noteRef.current?.scrollIntoView({ block: "center" });
      noteRef.current?.focus();
    }
  }, [focusNotes, r.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hook);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const saveNote = () => {
    if (!draft.trim()) return;
    addNote(r.id, draft.trim(), ME);
    setDraft("");
  };

  return (
    <div>
      {/* 1. Header */}
      <div className="flex items-start gap-4 pb-5">
        <RAvatar r={r} size={wide ? 64 : 52} />
        <div className="min-w-0 flex-1">
          <h2 className={`font-semibold tracking-tight text-gray-950 dark:text-neutral-50 ${wide ? "text-2xl" : "text-lg"}`}>{r.name}</h2>
          <p className="mt-0.5 text-sm text-gray-700 dark:text-neutral-200">{r.title}</p>
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            {r.affiliation.name} · {AFFILIATION_LABEL[r.affiliation.type]} · {flagOf(r.country)} {r.country}
          </p>
          <div className="mt-2 flex items-center gap-1">
            <SocialLinks r={r} size="md" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 rounded-xl bg-gray-50 p-3.5 text-sm dark:bg-neutral-900">
        <span className="text-xs text-gray-500 dark:text-neutral-400">Heat</span>
        <span>
          <HeatBadge heat={heat} size="lg" />
        </span>
        <span className="text-xs text-gray-500 dark:text-neutral-400">Owner</span>
        <span className="flex items-center gap-2">
          <OwnerBadge owner={owner} />
          {owner && <span className="text-sm text-gray-800 dark:text-neutral-100">{owner === ME ? "You" : owner}</span>}
          {owner === ME ? (
            <button type="button" onClick={() => unclaim(r.id)} className="cursor-pointer text-xs text-gray-500 underline-offset-2 hover:underline dark:text-neutral-400">
              Unclaim
            </button>
          ) : !owner ? (
            <button type="button" onClick={() => claim(r.id, ME)} className="cursor-pointer rounded-lg bg-gray-950 px-3 py-1 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950">
              Claim
            </button>
          ) : null}
        </span>
        <span className="text-xs text-gray-500 dark:text-neutral-400">Stage</span>
        <span>
          <StageSelect value={stage} onChange={(st) => setStage(r.id, st)} />
        </span>
        <span className="text-xs text-gray-500 dark:text-neutral-400">Why tracked</span>
        <span className="text-[13px] text-gray-700 dark:text-neutral-200">{r.nexus_reason}</span>
      </div>
      {heat.parts.length > 0 && (
        <details className="mt-2 rounded-xl border border-gray-100 px-3.5 py-2 dark:border-neutral-800">
          <summary className="cursor-pointer text-xs font-medium text-gray-500 dark:text-neutral-400">How heat is scored</summary>
          <div className="pt-2">
            <HeatBreakdown heat={heat} />
          </div>
        </details>
      )}

      {/* 2. Why now */}
      <Section title="Why now" count={r.signals.length}>
        {r.signals.length === 0 ? (
          <p className="text-sm text-gray-500">No signals yet.</p>
        ) : (
          <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-gray-100 dark:before:bg-neutral-800">
            {r.signals.map((sig, i) => {
              const look = SIGNAL_LOOK[sig.type];
              const Icon = look.icon;
              return (
                <li key={i} className="relative flex gap-3">
                  <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-neutral-950 ${look.tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm text-gray-800 dark:text-neutral-100">{sig.detail}</p>
                    <p className="text-xs text-gray-400">
                      {look.label} · {shortDate(sig.date)} · {ago(sig.date, now)} ago
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Section>

      {/* 3. Investor connections */}
      <Section title="Investor connections" count={r.investor_connections.length}>
        {r.investor_connections.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-neutral-400">No investor connections seen.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-neutral-800">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Investor</th>
                  <th className="px-3 py-2 font-medium">Firm</th>
                  <th className="px-3 py-2 font-medium">Stage</th>
                  <th className="px-3 py-2 font-medium">Platform</th>
                  <th className="px-3 py-2 text-right font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                {[...r.investor_connections]
                  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
                  .map((c, i) => (
                    <tr key={i} className="text-gray-700 dark:text-neutral-200">
                      <td className="px-3 py-2 font-medium text-gray-900 dark:text-neutral-50">{c.investor_name}</td>
                      <td className="px-3 py-2">{c.firm}</td>
                      <td className="px-3 py-2">{FIRM_STAGE_LABEL[c.firm_stage]}</td>
                      <td className="px-3 py-2">{c.platform === "x" ? "X" : "LinkedIn"}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap text-gray-500 tabular-nums dark:text-neutral-400">{shortDate(c.date)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* 4. Research */}
      <Section title="Research">
        <p className="text-sm leading-relaxed text-gray-700 dark:text-neutral-200">{r.research_summary}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.fields.map((f) => (
            <FieldChip key={f} field={f} />
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-4 gap-2">
          {(
            [
              ["h-index", fmt(r.metrics.h_index)],
              ["Citations", fmt(r.metrics.citations)],
              ["Cites, last 12m", fmt(r.metrics.citation_velocity_12m)],
              ["Works", fmt(r.metrics.works_count)],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="rounded-xl border border-gray-100 px-3 py-2 dark:border-neutral-800">
              <dt className="text-[11px] text-gray-500 dark:text-neutral-400">{k}</dt>
              <dd className="text-base font-semibold text-gray-950 tabular-nums dark:text-neutral-50">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-4 space-y-2">
          {r.top_papers.map((p) => (
            <li key={p.title}>
              <a href={p.url} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-3 rounded-lg px-1 py-1 hover:bg-gray-50 dark:hover:bg-neutral-900">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-gray-900 group-hover:underline dark:text-neutral-50">{p.title}</span>
                  <span className="text-xs text-gray-500 dark:text-neutral-400">
                    {p.venue} {p.year} · {fmt(p.citations)} citations
                  </span>
                </span>
                <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-gray-300 group-hover:text-gray-600" />
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {/* 5. Co-authors */}
      <Section title="Co-authors" count={coauthors.length}>
        {coauthors.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-neutral-400">No co-authors in our list yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {coauthors.map((c) => {
              const h = heats.get(c.id);
              const heating = h && h.band !== "Cool";
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpenResearcher(c.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[13px] hover:bg-gray-50 dark:hover:bg-neutral-900 ${heating ? "border-rose-200 dark:border-rose-500/40" : "border-gray-200 dark:border-neutral-700"}`}
                >
                  <RAvatar r={c} size={22} />
                  <span className="font-medium text-gray-800 dark:text-neutral-100">{c.name}</span>
                  {heating && <span className="rounded-full bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">{h.band} · {h.score}</span>}
                </button>
              );
            })}
          </div>
        )}
      </Section>

      {/* 6. Outreach hook */}
      <Section title="Outreach hook">
        <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-3.5 dark:bg-neutral-900">
          <p className="flex-1 text-sm leading-relaxed text-gray-800 dark:text-neutral-100">{hook}</p>
          <button type="button" onClick={copy} aria-label="Copy outreach line" className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </Section>

      {/* 7. Notes */}
      <Section title="Notes" count={notes.length} id="notes">
        <div className="rounded-xl border border-gray-200 focus-within:border-gray-400 dark:border-neutral-700">
          <textarea
            ref={noteRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveNote();
            }}
            rows={2}
            placeholder="Add a note for the team…"
            aria-label="New note"
            className="block w-full resize-none rounded-xl bg-transparent px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-neutral-100"
          />
          <div className="flex justify-end px-2 pb-2">
            <button type="button" onClick={saveNote} disabled={!draft.trim()} className="cursor-pointer rounded-lg bg-gray-950 px-3 py-1 text-xs font-medium text-white hover:bg-gray-800 disabled:cursor-default disabled:opacity-30 dark:bg-neutral-100 dark:text-neutral-950">
              Add note
            </button>
          </div>
        </div>
        <ul className="mt-3 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="flex gap-2.5">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${sourcerColor(n.author)}`}>{initials(n.author).slice(0, 2)}</span>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 dark:text-neutral-400">
                  <span className="font-medium text-gray-800 dark:text-neutral-100">{n.author}</span> · {shortDate(n.at)}, {new Date(n.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                </p>
                <p className="mt-0.5 text-sm whitespace-pre-wrap text-gray-800 dark:text-neutral-100">{n.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      <p className="pb-2 text-[11px] text-gray-400">Last checked {ago(r.last_checked_at, now)} ago</p>
    </div>
  );
}

/** Right-hand sheet that opens on row click. */
export function ProfileDrawer(props: ProfileProps & { onClose: () => void; onFullPage: () => void }) {
  const { onClose, onFullPage, r } = props;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    if (!props.focusNotes) scroller.current?.scrollTo({ top: 0 });
  }, [r.id, props.focusNotes]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${r.name} profile`}>
      <button type="button" aria-label="Close profile" onClick={onClose} className="absolute inset-0 cursor-default bg-gray-950/20 dark:bg-black/40" />
      <div className="relative flex h-full w-full max-w-[580px] flex-col bg-white shadow-2xl dark:bg-neutral-950">
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-2.5 dark:border-neutral-800">
          <button type="button" onClick={onFullPage} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800">
            <Maximize2 className="h-3.5 w-3.5" /> Open full page
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-6 pt-5">
          <ProfileBody {...props} />
        </div>
      </div>
    </div>
  );
}

/** The same profile, given the whole content area. */
export function ProfilePage(props: ProfileProps & { onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[880px] px-10 pt-6 pb-16">
      <button type="button" onClick={props.onBack} className="mb-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 -ml-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800">
        <ArrowLeft className="h-4 w-4" /> Researchers
      </button>
      <ProfileBody {...props} wide />
    </div>
  );
}
