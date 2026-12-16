import { ArrowDownWideNarrow, Check, ChevronDown, GitFork, Search, TrendingDown, TrendingUp, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { companyLogoUrl } from "../../utils/avatars";
import { PASSED_DEALS, PORTFOLIO_COMPANIES, TRACKED_COMPANIES, type TractionCompany } from "../traction";
import { CompanyTile } from "./common";
import { CountChips, EmptyFeed, StickyFilters } from "./feedBits";

type List = "passed-deals" | "tracked-companies" | "portfolio" | "oss";

/** The signed-in user, for "Added by me". */
const ME = "Arun Baburaj";

/* ---------- small helpers ---------- */

const toDate = (s: string | null) => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};
/** "Today", "Yesterday", "3d ago", "2w ago", else "Mar 30" (or "Dec 17, 2025" in another year). */
function when(s: string | null) {
  const d = toDate(s);
  if (!d) return "–";
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(new Date()) - day(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 35) return `${Math.round(days / 7)}w ago`;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

/** "16.82% Web Traffic Momentum" → { n: 16.82, value: "+16.8%", label: "Web traffic", up: true }. */
interface Metric {
  n: number;
  value: string;
  label: string;
  up: boolean;
}
function metric(text: string): Metric | null {
  const m = text.match(/^(-?[\d.]+)%\s+(.+)$/);
  if (!m) return null;
  const n = Number(m[1]);
  const label = m[2].replace(/\s+(Momentum|Surge|Decline|Dip|Downturn|Scale-up|Growth)\b.*$/i, "").trim();
  const pretty = label.charAt(0) + label.slice(1).toLowerCase();
  return { n, value: `${n >= 0 ? "+" : ""}${Math.abs(n) >= 100 ? Math.round(n) : n.toFixed(1)}%`, label: pretty, up: n >= 0 };
}

/** Every parsable metric on a company, biggest change first. */
function metricsOf(c: TractionCompany): Metric[] {
  return c.highlights
    .map(metric)
    .filter((m): m is Metric => m !== null)
    .sort((a, b) => Math.abs(b.n) - Math.abs(a.n));
}

/**
 * Bar length for a % change. Square root so a +776% surge reads as huge without flattening a +17%
 * bump to nothing; 800% fills the half. Falls can't pass -100%, so they never fill theirs.
 */
const reach = (n: number) => Math.max(0.04, Math.min(1, Math.sqrt(Math.abs(n) / 800)));

/* ---------- pieces ---------- */

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={on ? "Watching. Click to pause." : "Paused. Click to watch again."}
      onClick={onChange}
      className={`relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-neutral-100 ${on ? "bg-gray-600 dark:bg-neutral-400" : "bg-gray-200 dark:bg-neutral-700"}`}
    >
      <span className={`absolute h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none dark:bg-neutral-950 ${on ? "translate-x-4" : "translate-x-0.5"}`} />
    </button>
  );
}

function ToggleChip({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium ${
        on ? "border-gray-900 bg-gray-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
      }`}
    >
      {on && <Check className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

function Select<T extends string>({ value, onChange, label, options }: { value: T; onChange: (v: T) => void; label: string; options: { id: T; label: string }[] }) {
  return (
    <label className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-3 text-sm font-medium text-gray-700 outline-none hover:border-gray-300 focus-visible:border-gray-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-400" />
    </label>
  );
}

function CompanyLogo({ co }: { co: TractionCompany }) {
  const [step, setStep] = useState(co.domain ? 0 : 1);
  if (step > 1) return <CompanyTile name={co.name} size={40} />;
  const src = step === 0 ? `https://www.google.com/s2/favicons?domain=${co.domain}&sz=128` : companyLogoUrl(co.name);
  return <img src={src} alt="" onError={() => setStep((s) => s + 1)} className="h-10 w-10 shrink-0 rounded-xl border border-gray-100 bg-white object-contain p-1 dark:border-neutral-700" />;
}

/** The biggest change as a bar growing out of a zero line: right and green when rising, left and red when falling. */
function MoveBar({ m }: { m: Metric }) {
  const w = `${reach(m.n) * 50}%`;
  return (
    <div aria-hidden className="relative mt-1.5 h-1.5 w-full rounded-full bg-gray-100 dark:bg-neutral-800">
      <span className="absolute top-1/2 left-1/2 h-3 w-px -translate-y-1/2 bg-gray-300 dark:bg-neutral-600" />
      <span
        style={m.up ? { left: "50%", width: w } : { right: "50%", width: w }}
        className={`absolute inset-y-0 ${m.up ? "rounded-r-full bg-emerald-500" : "rounded-l-full bg-rose-500"}`}
      />
    </div>
  );
}

function Change({ metrics }: { metrics: Metric[] }) {
  if (!metrics.length) return <p className="text-xs text-gray-400 dark:text-neutral-500">No change yet</p>;
  const [top, ...rest] = metrics;
  return (
    <div className="min-w-0" title={metrics.map((m) => `${m.value} ${m.label.toLowerCase()}`).join(", ")}>
      <p className="flex min-w-0 items-baseline gap-1.5 text-sm">
        <span className={`font-semibold tabular-nums ${top.up ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{top.value}</span>
        <span className="truncate text-gray-600 dark:text-neutral-300">{top.label.toLowerCase()}</span>
        {rest.length > 0 && <span className="shrink-0 text-xs text-gray-400 dark:text-neutral-500">+{rest.length} more</span>}
      </p>
      <MoveBar m={top} />
    </div>
  );
}

const COMPANY_GRID = "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_80px_112px_44px] md:items-center md:gap-5";

function CompanyRow({ c, onToggle }: { c: TractionCompany; onToggle: () => void }) {
  const metrics = metricsOf(c);
  return (
    <div data-traction-row={c.id} className={`${COMPANY_GRID} flex flex-col gap-3 px-4 py-3.5 transition-opacity hover:bg-gray-50/70 dark:hover:bg-neutral-900/60 ${c.active ? "" : "opacity-50"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <CompanyLogo co={c} />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-baseline gap-1.5 text-sm font-medium text-gray-950 dark:text-neutral-50">
            <span className="truncate">{c.name}</span>
            {c.domain && c.domain !== c.name && (
              <a href={`https://${c.domain}`} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-normal text-gray-400 hover:text-gray-700 hover:underline dark:hover:text-neutral-200">
                {c.domain}
              </a>
            )}
          </p>
          <p className="truncate text-xs text-gray-500 dark:text-neutral-400" title={c.description}>
            {c.description}
          </p>
        </div>
        <div className="md:hidden">
          <Switch on={c.active} label={`Watch ${c.name}`} onChange={onToggle} />
        </div>
      </div>
      <Change metrics={metrics} />
      <p className="hidden truncate text-xs text-gray-600 md:block dark:text-neutral-300">{c.location ?? "Unknown"}</p>
      <p className="text-xs text-gray-700 md:text-right dark:text-neutral-300" title={`Signal ${c.signalDate ?? "–"}, last checked ${c.watchedOn}`}>
        <span className="md:hidden text-gray-400">{c.location ?? "Unknown"}, signal </span>
        {when(c.signalDate ?? c.watchedOn)}
      </p>
      <div className="hidden min-w-0 text-right text-xs md:block">
        {c.addedBy && <p className="truncate text-gray-700 dark:text-neutral-300">{c.addedBy}</p>}
        <p className="text-gray-400 dark:text-neutral-500">{when(c.addedOn)}</p>
      </div>
      <div className="hidden justify-end md:flex">
        <Switch on={c.active} label={`Watch ${c.name}`} onChange={onToggle} />
      </div>
    </div>
  );
}

/* ---------- view ---------- */

type Direction = "all" | "rising" | "falling";
type Sort = "latest" | "biggest";

const LISTS: { id: List; label: string }[] = [
  { id: "passed-deals", label: "Passed deals" },
  { id: "tracked-companies", label: "Tracked" },
  { id: "portfolio", label: "Portfolio" },
  { id: "oss", label: "Open source" },
];

const HINT: Record<List, string> = {
  "passed-deals": "Companies we passed on, re-checked for traffic, headcount and app growth. A rising one may be worth a second look.",
  "tracked-companies": "Companies the team chose to follow.",
  portfolio: "Our portfolio, watched for the same signals. A falling one may need a check-in.",
  oss: "Open source projects, watched for stars, forks and releases.",
};

/** Rising / Falling as one segmented control that also says how many of each there are. */
function DirectionSwitch({ value, onChange, rising, falling, total }: { value: Direction; onChange: (d: Direction) => void; rising: number; falling: number; total: number }) {
  const opts = [
    { id: "all" as const, label: "All", count: total, icon: null, tone: "" },
    { id: "rising" as const, label: "Rising", count: rising, icon: TrendingUp, tone: "text-emerald-600 dark:text-emerald-400" },
    { id: "falling" as const, label: "Falling", count: falling, icon: TrendingDown, tone: "text-rose-500 dark:text-rose-400" },
  ];
  return (
    <div role="group" aria-label="Direction" className="inline-flex rounded-xl border border-gray-200 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900">
      {opts.map(({ id, label, count, icon: Icon, tone }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-medium ${on ? "bg-gray-100 text-gray-950 dark:bg-neutral-800 dark:text-neutral-50" : "text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"}`}
          >
            {Icon && <Icon className={`h-4 w-4 ${tone}`} />}
            {label}
            <span className="text-gray-400 tabular-nums dark:text-neutral-500">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Traction: companies we passed on, follow or own, re-watched for growth. People now live in Scout. */
export function TractionView() {
  const [list, setList] = useState<List>("passed-deals");
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
  const [kind, setKind] = useState("");
  const [direction, setDirection] = useState<Direction>("all");
  const [sort, setSort] = useState<Sort>("latest");
  const [mine, setMine] = useState(false);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null);
  const [companies, setCompanies] = useState<Record<List, TractionCompany[]>>({ "passed-deals": PASSED_DEALS, "tracked-companies": TRACKED_COMPANIES, portfolio: PORTFOLIO_COMPANIES, oss: [] });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function reset() {
    setQ("");
    setUser("");
    setKind("");
    setDirection("all");
    setMine(false);
    setPaused(false);
  }

  const rows = companies[list];
  const users = useMemo(() => [...new Set(rows.map((r) => r.addedBy).filter(Boolean) as string[])].sort(), [rows]);
  const kinds = useMemo(() => [...new Set(rows.flatMap((r) => metricsOf(r).map((m) => m.label)))].sort(), [rows]);
  const needle = q.trim().toLowerCase();

  /** Everything but the direction filter, so Rising / Falling can count what they would show. */
  const base = rows
    .filter((r) => {
      if (needle && !`${r.name} ${r.domain ?? ""} ${r.description}`.toLowerCase().includes(needle)) return false;
      if (user && r.addedBy !== user) return false;
      if (mine && r.addedBy !== ME) return false;
      return paused || r.active;
    })
    .map((r) => {
      const ms = metricsOf(r).filter((m) => !kind || m.label === kind);
      return { r, ms, top: ms[0] as Metric | undefined };
    })
    .filter((x) => !kind || x.top);
  const rising = base.filter((x) => x.top?.up).length;
  const falling = base.filter((x) => x.top && !x.top.up).length;
  const shown = base
    .filter((x) => direction === "all" || (x.top && x.top.up === (direction === "rising")))
    .sort((a, b) => (sort === "biggest" ? Math.abs(b.top?.n ?? 0) - Math.abs(a.top?.n ?? 0) : 0));

  const pausedCount = rows.filter((r) => !r.active).length;
  const counts = LISTS.map((l) => ({ ...l, count: companies[l.id].filter((r) => r.active).length }));

  function toggle(id: string) {
    const target = rows.find((r) => r.id === id);
    if (!target) return;
    const apply = () => setCompanies((s) => ({ ...s, [list]: s[list].map((r) => (r.id === id ? { ...r, active: !r.active } : r)) }));
    apply();
    if (target.active) setToast({ text: `Paused ${target.name}`, undo: apply });
  }

  const tracked = list === "tracked-companies";

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <CountChips
        options={counts}
        value={list}
        onChange={(id) => {
          setList(id);
          reset();
        }}
      />
      <p className="mt-2 max-w-[72ch] text-sm text-gray-500 dark:text-neutral-400">{HINT[list]}</p>

      {list === "oss" ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-gray-200 px-6 py-14 text-center dark:border-neutral-800">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-300">
            <GitFork className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-medium text-gray-900 dark:text-neutral-100">No open source projects yet</p>
          <p className="mt-1 max-w-[420px] text-sm text-gray-500 dark:text-neutral-400">Track a project to see its stars, forks and releases here.</p>
        </div>
      ) : (
        <>
          <StickyFilters>
            <div className="flex flex-wrap items-center gap-2">
              <DirectionSwitch value={direction} onChange={setDirection} rising={rising} falling={falling} total={base.length} />
              <label className="relative flex min-w-[200px] flex-1 items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, domain or description"
                  aria-label="Search"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
              </label>
              {kinds.length > 1 && <Select value={kind} onChange={setKind} label="Metric" options={[{ id: "", label: "Any metric" }, ...kinds.map((k) => ({ id: k, label: k }))]} />}
              {users.length > 1 && !tracked && <Select value={user} onChange={setUser} label="Added by" options={[{ id: "", label: "Added by anyone" }, ...users.map((u) => ({ id: u, label: u }))]} />}
              {tracked && <ToggleChip on={mine} label="Added by me" onChange={setMine} />}
              {pausedCount > 0 && <ToggleChip on={paused} label={`Show paused (${pausedCount})`} onChange={setPaused} />}
            </div>
          </StickyFilters>

          {shown.length ? (
            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-neutral-800">
              <div className={`${COMPANY_GRID} hidden border-b border-gray-100 bg-gray-50/70 px-4 py-2 text-xs font-medium text-gray-500 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400`}>
                <span>Company</span>
                <span>
                  <button
                    type="button"
                    onClick={() => setSort(sort === "biggest" ? "latest" : "biggest")}
                    aria-pressed={sort === "biggest"}
                    title={sort === "biggest" ? "Sorted by biggest change. Click to sort by latest signal." : "Sort by biggest change"}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md hover:text-gray-900 dark:hover:text-neutral-100 ${sort === "biggest" ? "text-gray-900 dark:text-neutral-100" : ""}`}
                  >
                    Biggest change
                    <ArrowDownWideNarrow className={`h-3.5 w-3.5 ${sort === "biggest" ? "" : "opacity-40"}`} />
                  </button>
                </span>
                <span>Region</span>
                <button
                  type="button"
                  onClick={() => setSort("latest")}
                  aria-pressed={sort === "latest"}
                  title="Sort by latest signal"
                  className={`inline-flex cursor-pointer items-center justify-end gap-1 hover:text-gray-900 dark:hover:text-neutral-100 ${sort === "latest" ? "text-gray-900 dark:text-neutral-100" : ""}`}
                >
                  Signal
                  <ArrowDownWideNarrow className={`h-3.5 w-3.5 ${sort === "latest" ? "" : "opacity-40"}`} />
                </button>
                <span className="text-right">Added by</span>
                <span className="text-right">Watch</span>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-neutral-800">
                {shown.map(({ r }) => (
                  <CompanyRow key={r.id} c={r} onToggle={() => toggle(r.id)} />
                ))}
              </div>
            </div>
          ) : (
            <EmptyFeed text="No companies match" onClear={reset} />
          )}
          <p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400 dark:text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Passed and tracked people are in Scout now.
            </span>
            {shown.length > 0 && (
              <span className="tabular-nums">
                {shown.length} {shown.length === 1 ? "company" : "companies"}
              </span>
            )}
          </p>
        </>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-gray-950 py-2.5 pr-2 pl-4 text-sm text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-950">
          {toast.text}
          <button
            type="button"
            onClick={() => {
              toast.undo();
              setToast(null);
            }}
            className="cursor-pointer rounded-lg px-2 py-1 font-medium hover:underline"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
