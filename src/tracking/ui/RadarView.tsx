import { Atom, Boxes, ChevronDown, Clock, Cpu, EyeOff, Flame, Handshake, Hexagon, Layers, Leaf, Orbit, Radar, Rocket, Search, Shapes, Sparkles, Triangle, Waves, Zap, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useAssociateDb } from "../../associate/db/store";
import { newsMoney } from "../news";
import { MISS_META, median, radarRows, weeks, type MissKind, type RadarRow } from "../radar";
import { Avatar, FirmLogo } from "./common";

const DAY = 86_400_000;
/** The head-start track covers this many days before the round. */
const TRACK_DAYS = 120;

type SortKey = "round" | "raised" | "flagged";

// Series colours checked for colour-blind separation in light and dark mode; icons back them up.
const KIND_LOOK: Record<MissKind, { icon: LucideIcon; dot: string; hint: string }> = {
  "never-saw": { icon: EyeOff, dot: MISS_META["never-saw"].bar, hint: "Coverage gap" },
  "saw-no-action": { icon: Clock, dot: MISS_META["saw-no-action"].bar, hint: "Nobody reached out" },
  "met-lost": { icon: Handshake, dot: MISS_META["met-lost"].bar, hint: "Another fund won" },
};
const KINDS = Object.keys(MISS_META) as MissKind[];

type RangeKey = "30" | "90" | "365";
const RANGES: { key: RangeKey; label: string; sub: string }[] = [
  { key: "30", label: "30 days", sub: "last 30 days" },
  { key: "90", label: "90 days", sub: "last 90 days" },
  { key: "365", label: "12 months", sub: "last 12 months" },
];

const STAGE_TONE: Record<string, string> = {
  "Pre-seed": "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Seed: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "Series A": "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  "Series B": "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
};

const shortDate = (t: number | string) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const fullDate = (t: number | string) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** "X, founded by Y in Z, is building an AI copilot." → "Building an AI copilot". */
function pitch(summary: string): string {
  const m = summary.match(/is building (.+?)\.?$/i) ?? summary.match(/building (.+?)\.?(\s|$)/i);
  return m ? `Building ${m[1]}` : summary;
}

const GLYPHS: LucideIcon[] = [Hexagon, Zap, Leaf, Boxes, Sparkles, Waves, Atom, Layers, Orbit, Triangle, Cpu, Rocket, Shapes, Flame];

/** A placeholder logo per company: a glyph on a gradient, stable by name. */
function CompanyMark({ name }: { name: string }) {
  const h = [...name].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7);
  const hue = h % 360;
  const Glyph = GLYPHS[(h >>> 8) % GLYPHS.length];
  return (
    <span
      style={{ background: `linear-gradient(135deg, hsl(${hue} 78% 60%), hsl(${(hue + 35) % 360} 72% 42%))` }}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ring-1 ring-black/5"
      aria-hidden
    >
      <Glyph className="h-5 w-5" strokeWidth={2.25} />
    </span>
  );
}

/**
 * Who got there first: our flag (blue) and the winning fund's first touch (dark) on a track that
 * ends at the round (violet).
 */
function HeadStart({ r }: { r: RadarRow }) {
  const pos = (days: number) => `${100 - (Math.min(days, TRACK_DAYS) / TRACK_DAYS) * 100}%`;
  const us = r.weFlaggedDaysBefore;
  const them = r.firmEngagedDaysBefore;
  const caption =
    us === undefined
      ? `Only ${r.firm.name.split(" ")[0]} · ${weeks(them ?? 0)} before`
      : them === undefined || us === them
        ? `Flagged ${weeks(us)} before`
        : us > them
          ? `We were ${weeks(us - them)} earlier`
          : `They were ${weeks(them - us)} earlier`;
  const ahead = us !== undefined && (them === undefined || us >= them);
  return (
    <div className="min-w-0">
      <div className="relative h-4">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-100 dark:bg-neutral-800" />
        {us !== undefined && <div style={{ left: pos(us), right: 0 }} className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-blue-500/30" />}
        {them !== undefined && (
          <span
            title={`${r.firm.name} engaged ${fullDate(new Date(r.deal.at).getTime() - them * DAY)}${r.firmEngagedHow ? `: ${r.firmEngagedHow}` : ""}`}
            style={{ left: pos(them) }}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-gray-900 dark:border-neutral-900 dark:bg-neutral-200"
          />
        )}
        {us !== undefined && (
          <span
            title={`We flagged them ${fullDate(new Date(r.deal.at).getTime() - us * DAY)}`}
            style={{ left: pos(us) }}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-500 dark:border-neutral-900"
          />
        )}
        <span title={`Round ${fullDate(r.deal.at)}`} className="absolute top-1/2 right-0 h-3.5 w-1 -translate-y-1/2 rounded-full bg-violet-500" />
      </div>
      <p className={`mt-1 truncate text-xs ${ahead ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-neutral-400"}`}>{caption}</p>
    </div>
  );
}

const GRID = "grid grid-cols-[minmax(0,1fr)_124px_156px_148px_168px_152px] items-center gap-x-4 px-5";

/** Logo and name; hovering or focusing either shows what the company does. */
function CompanyCell({ r, company }: { r: RadarRow; company: string }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const show = (el: HTMLElement) => {
    const b = el.getBoundingClientRect();
    setPos({ top: b.bottom + 8, left: Math.min(b.left, window.innerWidth - 336) });
  };
  useEffect(() => {
    if (!pos) return;
    const hide = () => setPos(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [pos]);
  return (
    <div className="min-w-0">
      <span
        tabIndex={0}
        onMouseEnter={(e) => show(e.currentTarget)}
        onMouseLeave={() => setPos(null)}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={() => setPos(null)}
        className="inline-flex max-w-full cursor-default items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        <CompanyMark name={company} />
        <span className="truncate text-sm font-semibold text-gray-950 decoration-gray-300 underline-offset-4 hover:underline dark:text-neutral-50">{company}</span>
      </span>
      {pos && (
        <div role="tooltip" style={{ top: pos.top, left: pos.left }} className="fixed z-50 w-[320px] rounded-xl border border-gray-200 bg-white p-3.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <div className="flex items-center gap-2.5">
            <CompanyMark name={company} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-950 dark:text-neutral-50">{company}</p>
              <p className="truncate text-xs text-gray-500 dark:text-neutral-400">
                {r.deal.round ?? "Round"}
                {r.deal.amountUsdM !== undefined && ` · ${newsMoney(r.deal.amountUsdM)}`} · led by {r.firm.name}
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-sm leading-snug text-gray-700 dark:text-neutral-300">{pitch(r.deal.summary)}</p>
        </div>
      )}
    </div>
  );
}

function Row({ r, onOpenProfile }: { r: RadarRow; onOpenProfile: (id: string) => void }) {
  const meta = MISS_META[r.miss];
  const look = KIND_LOOK[r.miss];
  const Icon = look.icon;
  const company = r.deal.company ?? r.deal.headline;
  const stage = r.deal.round ?? "Round";
  return (
    <div className={`${GRID} min-h-[60px] py-2.5 hover:bg-gray-50/70 dark:hover:bg-neutral-800/40`}>
      <CompanyCell r={r} company={company} />

      <div className="min-w-0 text-right">
        <p className="text-base font-semibold tracking-tight text-gray-950 tabular-nums dark:text-neutral-50">{r.deal.amountUsdM !== undefined ? newsMoney(r.deal.amountUsdM) : "—"}</p>
        <p className="mt-0.5 flex items-center justify-end gap-1.5 text-xs whitespace-nowrap" title={fullDate(r.deal.at)}>
          <span className={`rounded px-1.5 py-px text-[11px] font-medium ${STAGE_TONE[stage] ?? STAGE_TONE.Seed}`}>{stage}</span>
          <span className="text-gray-500 tabular-nums dark:text-neutral-400">{shortDate(r.deal.at)}</span>
        </p>
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <FirmLogo firm={r.firm} size={28} />
        <span className="truncate text-[13px] font-medium text-gray-800 dark:text-neutral-200">{r.firm.name}</span>
      </div>

      {r.founder ? (
        <button type="button" onClick={() => onOpenProfile(r.founder!.id)} className="group flex min-w-0 cursor-pointer items-center gap-2 text-left">
          <Avatar name={r.founder.name} size={28} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-gray-800 group-hover:underline dark:text-neutral-200">{r.founder.name}</span>
            <span className="block truncate text-[11px] text-gray-400 dark:text-neutral-500">In FirstSignal</span>
          </span>
        </button>
      ) : r.founderName && r.miss !== "never-saw" ? (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={r.founderName} size={28} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-gray-800 dark:text-neutral-200">{r.founderName}</span>
            <span className="block truncate text-[11px] text-gray-400 dark:text-neutral-500">In FirstSignal</span>
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed border-gray-300 text-gray-400 dark:border-neutral-600">
            <EyeOff className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[13px] text-gray-400 dark:text-neutral-500">Not in FirstSignal</span>
        </div>
      )}

      <HeadStart r={r} />

      <div className="min-w-0">
        <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.tone}`}>
          <Icon className="h-3 w-3 shrink-0" />
          <span className="truncate">{meta.label}</span>
        </span>
        <p className="mt-1 truncate text-xs text-gray-500 dark:text-neutral-400" title={look.hint}>
          {r.metOn ? `Met ${shortDate(r.metOn)} · ${r.firm.name.split(" ")[0]} won` : look.hint}
        </p>
      </div>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  const active = value !== options[0][0];
  return (
    <label className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`cursor-pointer appearance-none rounded-xl border py-1.5 pr-8 pl-3 text-sm outline-none ${
          active ? "border-gray-900 bg-gray-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        }`}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <ChevronDown className={`pointer-events-none absolute right-2.5 h-4 w-4 ${active ? "text-white/70 dark:text-neutral-500" : "text-gray-400"}`} />
    </label>
  );
}

interface MonthBucket {
  key: string;
  label: string;
  long: string;
  inRange: boolean;
  partial: boolean;
  counts: Record<MissKind, number>;
  total: number;
}

/** The last 12 calendar months, each split by why we missed. */
function monthBuckets(rows: RadarRow[], rangeStart: number): MonthBucket[] {
  const now = new Date();
  const out: MonthBucket[] = [];
  for (let i = 11; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const counts: Record<MissKind, number> = { "never-saw": 0, "saw-no-action": 0, "met-lost": 0 };
    for (const r of rows) {
      const t = new Date(r.deal.at).getTime();
      if (t >= start.getTime() && t < end.getTime()) counts[r.miss] += 1;
    }
    out.push({
      key: start.toISOString(),
      label: start.toLocaleDateString("en-US", { month: "short" }),
      long: start.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      inRange: end.getTime() > rangeStart,
      partial: i === 0,
      counts,
      total: counts["never-saw"] + counts["saw-no-action"] + counts["met-lost"],
    });
  }
  return out;
}

const CHART_H = 132;

/** Monthly stacked bars: rounds we missed, by reason. Months outside the selected range are dimmed. */
function TrendChart({ months }: { months: MonthBucket[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const raw = Math.max(1, ...months.map((m) => m.total));
  const step = raw <= 10 ? 5 : raw <= 40 ? 10 : 20;
  const max = Math.ceil(raw / step) * step;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const first = months[0];
  const last = months[months.length - 1];
  const neverShare = (m: MonthBucket) => (m.total ? Math.round((m.counts["never-saw"] / m.total) * 100) : 0);
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-950 dark:text-neutral-50">Missed rounds per month</p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-neutral-400">
            Never saw them: {neverShare(first)}% of misses in {first.label}, {neverShare(last)}% in {last.label}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-neutral-300">
          {KINDS.map((k) => {
            const Icon = KIND_LOOK[k].icon;
            return (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${KIND_LOOK[k].dot}`} />
                <Icon className="h-3 w-3 text-gray-400" />
                {MISS_META[k].label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="relative mt-5 flex gap-2" style={{ height: CHART_H + 22 }}>
        <div className="relative w-6 shrink-0 text-right text-[10px] text-gray-400 tabular-nums dark:text-neutral-500" style={{ height: CHART_H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: CHART_H - (t / max) * CHART_H }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {ticks.map((t) => (
            <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? "border-gray-300 dark:border-neutral-600" : "border-gray-100 dark:border-neutral-800"}`} style={{ top: CHART_H - (t / max) * CHART_H }} />
          ))}
          <div className="absolute inset-x-0 top-0 flex items-end" style={{ height: CHART_H }}>
            {months.map((m, i) => (
              <div
                key={m.key}
                className="relative flex h-full flex-1 cursor-default flex-col items-center justify-end"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                tabIndex={0}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${m.long}: ${m.total} missed rounds`}
              >
                {hover === i && <div className="absolute inset-y-0 inset-x-0.5 rounded-md bg-gray-100/70 dark:bg-neutral-800/60" />}
                <span className="relative mb-1 text-[10px] font-medium text-gray-500 tabular-nums dark:text-neutral-400">{m.total || ""}</span>
                <div className={`relative flex w-[min(28px,60%)] flex-col-reverse gap-[2px] transition-opacity ${m.inRange ? "" : "opacity-35"}`} style={{ height: (m.total / max) * CHART_H }}>
                  {KINDS.map((k) =>
                    m.counts[k] ? <div key={k} className={`${KIND_LOOK[k].dot} w-full first:rounded-b-[2px] last:rounded-t-[4px]`} style={{ flex: m.counts[k] }} /> : null,
                  )}
                </div>
                {hover === i && (
                  <div role="tooltip" className={`pointer-events-none absolute bottom-full z-20 mb-1 w-[200px] rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-neutral-700 dark:bg-neutral-900 ${i > 8 ? "right-0" : i < 3 ? "left-0" : "left-1/2 -translate-x-1/2"}`}>
                    <p className="font-semibold text-gray-950 dark:text-neutral-50">
                      {m.long}
                      {m.partial && <span className="font-normal text-gray-400"> · so far</span>}
                    </p>
                    {KINDS.map((k) => (
                      <p key={k} className="mt-1.5 flex items-center justify-between gap-3 text-gray-600 dark:text-neutral-300">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-sm ${KIND_LOOK[k].dot}`} />
                          {MISS_META[k].label}
                        </span>
                        <span className="text-gray-950 tabular-nums dark:text-neutral-50">{m.counts[k]}</span>
                      </p>
                    ))}
                    <p className="mt-2 flex justify-between border-t border-gray-100 pt-2 font-medium text-gray-950 dark:border-neutral-800 dark:text-neutral-50">
                      <span>Total</span>
                      <span className="tabular-nums">{m.total}</span>
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 flex" style={{ top: CHART_H + 6 }}>
            {months.map((m) => (
              <span key={m.key} className={`flex-1 text-center text-[10px] ${m.inRange ? "font-medium text-gray-600 dark:text-neutral-300" : "text-gray-400 dark:text-neutral-500"}`}>
                {m.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>Missed rounds per month by reason</caption>
        <thead>
          <tr>
            <th>Month</th>
            {KINDS.map((k) => (
              <th key={k}>{MISS_META[k].label}</th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.key}>
              <td>{m.long}</td>
              {KINDS.map((k) => (
                <td key={k}>{m.counts[k]}</td>
              ))}
              <td>{m.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/80">
      <p className="text-xs font-medium text-gray-500 dark:text-neutral-400">{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${accent ?? "text-gray-950 dark:text-neutral-50"}`}>{value}</p>
      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-neutral-400">{sub}</p>
    </div>
  );
}

export function RadarView({ onOpenProfile }: { onOpenProfile: (personId: string) => void }) {
  useAssociateDb();
  const [filter, setFilter] = useState<MissKind | "all">("all");
  const [sort, setSort] = useState<SortKey>("round");
  const [q, setQ] = useState("");
  const [range, setRange] = useState<RangeKey>("30");
  const [stage, setStage] = useState("all");
  const [country, setCountry] = useState("all");
  const [sector, setSector] = useState("all");
  const all = radarRows();
  const rangeStart = Date.now() - Number(range) * DAY;
  const rangeSub = RANGES.find((x) => x.key === range)!.sub;
  const optionsFor = (get: (r: RadarRow) => string | undefined) => [...new Set(all.flatMap((r) => get(r) ?? []))].sort();
  const stages = ["Pre-seed", "Seed", "Series A", "Series B"].filter((s) => all.some((r) => r.deal.round === s));
  const countries = optionsFor((r) => r.country);
  const sectors = optionsFor((r) => r.sector);
  // Stage, country and sector apply to everything; the date range applies to the stats and the table.
  const scoped = all.filter((r) => (stage === "all" || r.deal.round === stage) && (country === "all" || r.country === country) && (sector === "all" || r.sector === sector));
  const rows = scoped.filter((r) => new Date(r.deal.at).getTime() >= rangeStart);
  const months = monthBuckets(scoped, rangeStart);
  const filtersOn = stage !== "all" || country !== "all" || sector !== "all";
  const counts: Record<MissKind, number> = { "never-saw": 0, "saw-no-action": 0, "met-lost": 0 };
  const capitalBy: Record<MissKind, number> = { "never-saw": 0, "saw-no-action": 0, "met-lost": 0 };
  for (const r of rows) {
    counts[r.miss] += 1;
    capitalBy[r.miss] += r.deal.amountUsdM ?? 0;
  }

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => filter === "all" || r.miss === filter)
    .filter((r) => !needle || `${r.deal.company ?? ""} ${r.firm.name} ${r.founder?.name ?? r.founderName ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === "raised") return (b.deal.amountUsdM ?? -1) - (a.deal.amountUsdM ?? -1);
      if (sort === "flagged") return (b.weFlaggedDaysBefore ?? -1) - (a.weFlaggedDaysBefore ?? -1);
      return new Date(b.deal.at).getTime() - new Date(a.deal.at).getTime();
    });

  const ourLead = median(rows.flatMap((r) => (r.weFlaggedDaysBefore !== undefined ? [r.weFlaggedDaysBefore] : [])));
  const theirLead = median(rows.flatMap((r) => (r.firmEngagedDaysBefore !== undefined ? [r.firmEngagedDaysBefore] : [])));
  const capital = rows.reduce((sum, r) => sum + (r.deal.amountUsdM ?? 0), 0);
  const seen = rows.filter((r) => r.weFlaggedDaysBefore !== undefined);
  const first = seen.filter((r) => r.firmEngagedDaysBefore === undefined || r.weFlaggedDaysBefore! >= r.firmEngagedDaysBefore).length;

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Date range" className="inline-flex rounded-xl border border-gray-200 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900">
          {RANGES.map((x) => (
            <button
              key={x.key}
              type="button"
              aria-pressed={range === x.key}
              onClick={() => setRange(x.key)}
              className={`cursor-pointer rounded-[10px] px-3 py-1 text-sm transition-colors ${range === x.key ? "bg-gray-950 font-medium text-white dark:bg-neutral-100 dark:text-neutral-950" : "text-gray-600 hover:text-gray-950 dark:text-neutral-300 dark:hover:text-neutral-50"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
        <span className="mx-1 h-5 w-px bg-gray-200 dark:bg-neutral-700" />
        <Select label="Stage" value={stage} onChange={setStage} options={[["all", "All stages"], ...stages.map((s): [string, string] => [s, s])]} />
        <Select label="Country" value={country} onChange={setCountry} options={[["all", "All countries"], ...countries.map((s): [string, string] => [s, s])]} />
        <Select label="Sector" value={sector} onChange={setSector} options={[["all", "All sectors"], ...sectors.map((s): [string, string] => [s, s])]} />
        {filtersOn && (
          <button
            type="button"
            onClick={() => {
              setStage("all");
              setCountry("all");
              setSector("all");
            }}
            className="cursor-pointer px-1 text-sm text-gray-500 underline-offset-4 hover:text-gray-900 hover:underline dark:text-neutral-400 dark:hover:text-neutral-100"
          >
            Clear
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-white via-white to-violet-50 p-5 dark:border-neutral-800 dark:from-neutral-900 dark:via-neutral-900 dark:to-violet-950/40">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900">
            <Radar className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold text-gray-950 dark:text-neutral-50">Deals we missed</p>
            <p className="mt-0.5 max-w-[720px] text-sm text-gray-600 dark:text-neutral-300">
              Every APAC round another fund leads, checked against FirstSignal: did we see the founder, did we act, and who got there first.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <Stat label="Rounds missed" value={String(rows.length)} sub={`led by other funds · ${rangeSub}`} />
          <Stat label="Capital raised" value={newsMoney(capital)} sub={`${newsMoney(capitalBy["saw-no-action"] + capitalBy["met-lost"])} by founders we'd seen`} />
          <Stat label="We saw them first" value={`${first} of ${seen.length}`} sub="flagged before the winning fund" accent="text-blue-600 dark:text-blue-400" />
          <Stat label="Median head start" value={ourLead !== undefined ? weeks(ourLead) : "—"} sub={theirLead !== undefined ? `vs ${weeks(theirLead)} for the winning fund` : "before the round"} />
        </div>

        <div className="mt-5">
          <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-800">
            {KINDS.map((k) => (
              <div key={k} style={{ width: `${rows.length ? (counts[k] / rows.length) * 100 : 0}%` }} className={`${KIND_LOOK[k].dot} transition-opacity ${filter !== "all" && filter !== k ? "opacity-25" : ""}`} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {KINDS.map((k) => {
              const meta = MISS_META[k];
              const Icon = KIND_LOOK[k].icon;
              const active = filter === k;
              const share = rows.length ? Math.round((counts[k] / rows.length) * 100) : 0;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(active ? "all" : k)}
                  title={meta.gap}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                    active ? "border-gray-900 bg-gray-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 opacity-70" />
                  <span className="font-medium">{meta.label}</span>
                  <span className={active ? "opacity-70" : "text-gray-400"}>
                    {counts[k]} · {share}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <TrendChart months={months} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-gray-950 dark:text-neutral-50">
          {filter === "all" ? "All rounds" : MISS_META[filter].label}
          <span className="ml-1.5 font-normal text-gray-400">{shown.length}</span>
        </h2>
        <div className="flex items-center gap-2">
          <label className="relative inline-flex items-center">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort deals"
              className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-1.5 pr-8 pl-3 text-sm text-gray-700 outline-none hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <option value="round">Newest round</option>
              <option value="raised">Biggest raise</option>
              <option value="flagged">Flagged earliest</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-400" />
          </label>
          <label className="relative flex w-[240px] items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search deals"
              aria-label="Search deals"
              className="w-full rounded-xl border border-gray-200 bg-white py-1.5 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="min-w-[1000px]">
          <div className={`${GRID} h-10 border-b border-gray-200 bg-gray-50 text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400`}>
            <span>Company</span>
            <span className="text-right">Raised</span>
            <span>Led by</span>
            <span>Founder</span>
            <span>Who got there first</span>
            <span>Why we missed</span>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-neutral-800">
            {shown.map((r) => (
              <Row key={r.deal.id} r={r} onOpenProfile={onOpenProfile} />
            ))}
          </div>
          {shown.length === 0 && <p className="px-5 py-10 text-center text-sm text-gray-500 dark:text-neutral-400">No deals match.</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400 dark:text-neutral-500">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" /> We flagged
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-gray-900 dark:bg-neutral-200" /> Winning fund engaged
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-1 rounded-full bg-violet-500" /> Round · track covers {TRACK_DAYS} days
          </span>
        </span>
        <span>Demo data: rounds, meetings and each fund&rsquo;s first touch are invented for the prototype.</span>
      </div>
    </div>
  );
}
