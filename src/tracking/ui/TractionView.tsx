import { ArrowDownRight, ArrowUpRight, Check, ChevronDown, GitFork, MapPin, Search, Star, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { companyLogoUrl } from "../../utils/avatars";
import { PASSED_DEALS, PORTFOLIO_COMPANIES, TRACKED_COMPANIES, type TractionCompany } from "../traction";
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

/** "16.82% Web Traffic Momentum" → +16.8% · Web traffic, rising. */
function metric(text: string): { value: string; label: string; up: boolean } | null {
  const m = text.match(/^(-?[\d.]+)%\s+(.+)$/);
  if (!m) return null;
  const n = Number(m[1]);
  const label = m[2].replace(/\s+(Momentum|Surge|Decline|Dip|Downturn|Scale-up|Growth)\b.*$/i, "").trim();
  const pretty = label.charAt(0) + label.slice(1).toLowerCase();
  return { value: `${n >= 0 ? "+" : ""}${Math.abs(n) >= 100 ? Math.round(n) : n.toFixed(1)}%`, label: pretty, up: n >= 0 };
}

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
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-gray-200 dark:bg-neutral-700"}`}
    >
      <span className={`absolute h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${on ? "translate-x-[18px]" : "translate-x-0.5"}`} />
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

function CompanyLogo({ co }: { co: TractionCompany }) {
  const [failed, setFailed] = useState(false);
  const src = co.domain && !failed ? `https://www.google.com/s2/favicons?domain=${co.domain}&sz=128` : companyLogoUrl(co.name);
  return <img src={src} alt="" onError={() => setFailed(true)} className="h-10 w-10 shrink-0 rounded-xl border border-gray-100 bg-white object-contain p-1 dark:border-neutral-700" />;
}

function AddedBy({ by, on }: { by: string | null; on: string }) {
  return (
    <div className="min-w-0 text-right text-xs">
      <p className="truncate text-gray-700 dark:text-neutral-300">{by ?? "—"}</p>
      <p className="text-gray-400 dark:text-neutral-500">{when(on)}</p>
    </div>
  );
}

const COMPANY_GRID = "grid grid-cols-[minmax(0,2fr)_minmax(0,1.7fr)_minmax(0,0.9fr)_84px_110px_40px] items-center gap-4";

function TableHead({ grid, cols }: { grid: string; cols: [string, string?][] }) {
  return (
    <div className={`${grid} border-b border-gray-100 bg-gray-50/70 px-4 py-2 text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400`}>
      {cols.map(([c, cls]) => (
        <span key={c} className={cls}>
          {c}
        </span>
      ))}
    </div>
  );
}

function CompanyRow({ c, onToggle }: { c: TractionCompany; onToggle: () => void }) {
  const metrics = c.highlights.map((h) => ({ h, m: metric(h) }));
  return (
    <div data-traction-row={c.id} className={`${COMPANY_GRID} px-4 py-3 transition-opacity hover:bg-gray-50/70 dark:hover:bg-neutral-900/60 ${c.active ? "" : "opacity-50"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <CompanyLogo co={c} />
        <div className="min-w-0">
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
      </div>
      <div className="flex min-w-0 flex-wrap gap-1">
        {metrics.length === 0 && <span className="text-xs text-gray-400">No changes yet</span>}
        {metrics.slice(0, 2).map(({ h, m }) =>
          m ? (
            <span key={h} title={h} className="inline-flex max-w-full items-center gap-1 rounded-full bg-gray-50 px-2 py-0.5 text-xs dark:bg-neutral-800/70">
              {m.up ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-600" /> : <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-rose-500" />}
              <span className={`font-semibold tabular-nums ${m.up ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{m.value}</span>
              <span className="truncate text-gray-600 dark:text-neutral-300">{m.label}</span>
            </span>
          ) : (
            <span key={h} className="truncate text-xs text-gray-600 dark:text-neutral-300">
              {h}
            </span>
          ),
        )}
        {metrics.length > 2 && (
          <span className="rounded-full px-1.5 py-0.5 text-xs text-gray-400" title={c.highlights.slice(2).join(" · ")}>
            +{metrics.length - 2}
          </span>
        )}
      </div>
      <p className="flex min-w-0 items-center gap-1 text-xs text-gray-600 dark:text-neutral-300">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
        <span className="truncate">{c.location ?? "Unknown"}</span>
      </p>
      <p className="text-right text-xs text-gray-700 dark:text-neutral-300" title={`Signal ${c.signalDate ?? "–"} · last checked ${c.watchedOn}`}>
        {when(c.signalDate ?? c.watchedOn)}
      </p>
      <AddedBy by={c.addedBy} on={c.addedOn} />
      <div className="flex justify-end">
        <Switch on={c.active} label={`Watch ${c.name}`} onChange={onToggle} />
      </div>
    </div>
  );
}

/* ---------- view ---------- */

const LISTS: { id: List; label: string }[] = [
  { id: "passed-deals", label: "Passed deals" },
  { id: "tracked-companies", label: "Tracked" },
  { id: "portfolio", label: "Portfolio" },
  { id: "oss", label: "Open source" },
];

const HINT: Record<List, string> = {
  "passed-deals": "Companies we passed on, re-checked for traffic, headcount and app growth.",
  "tracked-companies": "Companies the team chose to follow.",
  portfolio: "Our portfolio, watched for the same signals.",
  oss: "Open source projects, watched for stars, forks and releases.",
};

/** Traction: companies we passed on, follow or own, re-watched for growth. People now live in Scout. */
export function TractionView() {
  const [list, setList] = useState<List>("passed-deals");
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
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
    setMine(false);
    setPaused(false);
  }

  const rows = companies[list];
  const users = useMemo(() => [...new Set(rows.map((r) => r.addedBy).filter(Boolean) as string[])].sort(), [rows]);
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => {
    if (needle && !`${r.name} ${r.domain ?? ""} ${r.description}`.toLowerCase().includes(needle)) return false;
    if (user && r.addedBy !== user) return false;
    if (mine && r.addedBy !== ME) return false;
    return paused || r.active;
  });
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
      <div className="flex flex-wrap items-center gap-3">
        <CountChips
          options={counts}
          value={list}
          onChange={(id) => {
            setList(id);
            reset();
          }}
        />
        <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-neutral-500">
          <Users className="h-3.5 w-3.5" /> Passed and tracked people now show in Scout
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-500 dark:text-neutral-400">{HINT[list]}</p>

      {list === "oss" ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-gray-200 px-6 py-14 text-center dark:border-neutral-800">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-300">
            <GitFork className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-medium text-gray-900 dark:text-neutral-100">No open source projects yet</p>
          <p className="mt-1 max-w-[420px] text-sm text-gray-500 dark:text-neutral-400">Track a project to see its stars, forks and releases here.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs text-gray-400">
            <Star className="h-3.5 w-3.5" /> Stars · <GitFork className="h-3.5 w-3.5" /> Forks · Releases
          </span>
        </div>
      ) : (
        <>
          <StickyFilters>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex min-w-[220px] flex-1 items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, domain or description"
                  aria-label="Search"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
              </label>
              {users.length > 1 && !tracked && (
                <label className="relative inline-flex items-center">
                  <select
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    aria-label="Added by"
                    className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-3 text-sm font-medium text-gray-700 outline-none hover:border-gray-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                  >
                    <option value="">Added by anyone</option>
                    {users.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-400" />
                </label>
              )}
              {tracked && <ToggleChip on={mine} label="Added by me" onChange={setMine} />}
              {pausedCount > 0 && <ToggleChip on={paused} label={`Show paused (${pausedCount})`} onChange={setPaused} />}
            </div>
          </StickyFilters>

          {shown.length ? (
            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-neutral-800">
              <TableHead grid={COMPANY_GRID} cols={[["Company"], ["Traction"], ["Region"], ["Signal", "text-right"], ["Added by", "text-right"], ["Watch", "text-right"]]} />
              <div className="divide-y divide-gray-100 dark:divide-neutral-800">
                {shown.map((r) => (
                  <CompanyRow key={r.id} c={r} onToggle={() => toggle(r.id)} />
                ))}
              </div>
            </div>
          ) : (
            <EmptyFeed text="No companies match" onClear={reset} />
          )}
          {shown.length > 0 && (
            <p className="mt-3 text-center text-xs text-gray-400 tabular-nums">
              {shown.length} {shown.length === 1 ? "company" : "companies"}
            </p>
          )}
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
