import { BarChart3, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, GitFork, Globe, Laptop, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { SignalWaveIcon } from "../../components/icons/SignalWaveIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { companyLogoUrl, personPhotoUrl } from "../../utils/avatars";
import { PASSED_DEALS, PASSED_SIGNALS, PORTFOLIO_COMPANIES, TRACKED_COMPANIES, TRACKED_PEOPLE, type TractionCompany, type TractionPerson } from "../traction";

type Tab = "passed-signals" | "tracked-people" | "passed-deals" | "tracked-companies" | "tracked-oss" | "portfolio";

const TABS: { id: Tab; label: string }[] = [
  { id: "passed-signals", label: "Passed Signals" },
  { id: "tracked-people", label: "Tracked People" },
  { id: "passed-deals", label: "Passed Deals" },
  { id: "tracked-companies", label: "Tracked Companies" },
  { id: "tracked-oss", label: "Tracked OSS" },
  { id: "portfolio", label: "Portfolio Companies" },
];

/** The signed-in user, for the "My tracked …" filters. */
const ME = "Arun Baburaj";

const PEOPLE_GRID = "grid grid-cols-[minmax(0,2.4fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_minmax(0,1fr)_56px] items-center gap-3";
const COMPANY_GRID = "grid grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_minmax(0,1fr)_56px] items-center gap-3";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Green pill switch: on = being watched. */
function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full border-2 transition-colors ${on ? "border-emerald-600 dark:border-emerald-400" : "border-gray-300 dark:border-neutral-600"}`}
    >
      <span className={`absolute h-2.5 w-2.5 rounded-full border-2 transition-all ${on ? "left-[18px] border-emerald-600 dark:border-emerald-400" : "left-[3px] border-gray-300 dark:border-neutral-600"}`} />
    </button>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700 select-none dark:text-neutral-200">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-blue-600" />
      {label}
    </label>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative flex w-full max-w-[320px] items-center">
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-lg border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      />
    </label>
  );
}

function UserSelect({ value, onChange, users }: { value: string; onChange: (v: string) => void; users: string[] }) {
  return (
    <label className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Added by"
        className="w-[180px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white py-2 pr-8 pl-3 text-sm text-gray-800 outline-none focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      >
        <option value="">All Users</option>
        {users.map((u) => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-500" />
    </label>
  );
}

function Highlights({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-gray-400">–</span>;
  return (
    <ul className="min-w-0 space-y-0.5 text-[13px] text-gray-800 dark:text-neutral-200">
      {items.slice(0, 2).map((h) => (
        <li key={h} className="flex min-w-0 gap-2" title={h}>
          <span aria-hidden>•</span>
          <span className="truncate">{h}</span>
        </li>
      ))}
      {items.length > 2 && <li className="pl-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">+{items.length - 2} more</li>}
    </ul>
  );
}

function AddedOn({ date, by }: { date: string; by: string | null }) {
  return (
    <div className="text-[13px] text-gray-800 dark:text-neutral-200">
      {date}
      {by && <p className="truncate text-xs text-gray-500 italic dark:text-neutral-400">{by}</p>}
    </div>
  );
}

function PersonAvatar({ p }: { p: TractionPerson }) {
  return (
    <span className="relative shrink-0">
      {p.photo ? (
        <img src={personPhotoUrl(p.id)} alt="" className="h-11 w-11 rounded-full object-cover" />
      ) : (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600 dark:bg-neutral-700 dark:text-neutral-200">{initials(p.name)}</span>
      )}
      {p.score !== null && (
        <span
          className={`absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white text-[9px] font-semibold text-gray-800 dark:bg-neutral-900 dark:text-neutral-100 ${p.score >= 70 ? "border-emerald-500" : p.score >= 55 ? "border-amber-400" : "border-orange-400"}`}
          title={`Signal score ${p.score}`}
        >
          {p.score}
        </span>
      )}
    </span>
  );
}

type IconProps = { className?: string; "aria-label"?: string };
const Instagram = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} role="img" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
const Facebook = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" role="img" {...p}>
    <path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 12 2z" />
  </svg>
);

const SOCIAL_ICON = {
  web: Globe,
  linkedin: LinkedinIcon,
  x: TwitterIcon,
  instagram: Instagram,
  facebook: Facebook,
} as const;

function CompanyLogo({ co }: { co: TractionCompany }) {
  const [failed, setFailed] = useState(false);
  const src = co.domain && !failed ? `https://www.google.com/s2/favicons?domain=${co.domain}&sz=128` : companyLogoUrl(co.name);
  return <img src={src} alt="" onError={() => setFailed(true)} className="h-11 w-11 shrink-0 rounded-full border border-gray-100 bg-white object-contain p-1 dark:border-neutral-700" />;
}

function Header({ grid, cols }: { grid: string; cols: string[] }) {
  return (
    <div className={`${grid} border-b border-gray-100 bg-gray-50/70 px-3 py-3 text-xs font-medium tracking-wider text-gray-500 uppercase dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400`}>
      {cols.map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
  );
}

function Footer({ n, noun }: { n: number; noun: string }) {
  const btn = "flex h-8 w-8 items-center justify-center rounded-md text-gray-400";
  return (
    <div className="mt-3 flex items-center justify-between px-1 text-sm text-gray-600 dark:text-neutral-400">
      <span>
        {n ? `1 - ${n} of ${n}` : "0"} {noun}
      </span>
      <div className="flex items-center gap-1" aria-label="Pagination">
        <span className={btn}>
          <ChevronsLeft className="h-4 w-4" />
        </span>
        <span className={btn}>
          <ChevronLeft className="h-4 w-4" />
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600 text-sm font-medium text-white">1</span>
        <span className={btn}>
          <ChevronRight className="h-4 w-4" />
        </span>
        <span className={btn}>
          <ChevronsRight className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function NoMatches({ noun }: { noun: string }) {
  return <p className="py-14 text-center text-sm text-gray-500 dark:text-neutral-400">No {noun} match your search or filters.</p>;
}

/** Passed Signals and Tracked People: people we re-watch for changes. */
function PeopleTab({ rows, setRows, kind }: { rows: TractionPerson[]; setRows: (r: TractionPerson[]) => void; kind: "passed" | "tracked" }) {
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
  const [inactive, setInactive] = useState(false);
  const [mine, setMine] = useState(false);
  const [signal, setSignal] = useState(false);
  const users = useMemo(() => [...new Set(rows.map((r) => r.addedBy).filter(Boolean) as string[])].sort(), [rows]);
  const needle = q.trim().toLowerCase();
  const list = rows.filter(
    (r) =>
      (!needle || `${r.name} ${r.headline} linkedin.com/in/${r.id}`.toLowerCase().includes(needle)) &&
      (!user || r.addedBy === user) &&
      (kind === "tracked" || inactive || r.active) &&
      (!mine || r.addedBy === ME) &&
      (!signal || r.isSignal),
  );
  const toggle = (id: string) => setRows(rows.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 pb-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search by name or linkedin..." />
        {kind === "passed" && <UserSelect value={user} onChange={setUser} users={users} />}
        {kind === "passed" ? <Check label="Show Inactive" checked={inactive} onChange={setInactive} /> : <Check label="My Tracked People" checked={mine} onChange={setMine} />}
        <Check label="Is Signal" checked={signal} onChange={setSignal} />
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-800">
        <Header grid={PEOPLE_GRID} cols={["Profile", "Location", "Highlights", "Change on", "Last watched", "Added on", kind === "passed" ? "Status" : "Track"]} />
        {list.length ? (
          list.map((r) => (
            <div key={r.id} data-traction-row={r.id} className={`${PEOPLE_GRID} border-b border-gray-100 px-3 py-3 last:border-b-0 hover:bg-gray-50/70 dark:border-neutral-800 dark:hover:bg-neutral-900/60 ${r.active ? "" : "opacity-50"}`}>
              <div className="flex min-w-0 items-center gap-3">
                <PersonAvatar p={r} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[15px] font-medium text-gray-950 dark:text-neutral-50">
                    <span className="truncate">{r.name}</span>
                    <a href={`https://www.linkedin.com/in/${r.id}`} target="_blank" rel="noreferrer" aria-label={`${r.name} on LinkedIn`} className="shrink-0 text-gray-800 hover:text-blue-700 dark:text-neutral-200">
                      <LinkedinIcon className="h-3.5 w-3.5" />
                    </a>
                    <SignalWaveIcon className={`h-4 w-4 shrink-0 ${r.isSignal ? "text-emerald-500" : "text-gray-400"}`} aria-label={r.isSignal ? "Is a signal" : "Not a signal"} />
                  </p>
                  <p className="truncate text-[13px] text-gray-500 dark:text-neutral-400" title={r.headline}>
                    {r.headline}
                  </p>
                </div>
              </div>
              <p className="truncate text-[13px] text-gray-800 dark:text-neutral-200" title={r.location}>
                {r.location}
              </p>
              <Highlights items={r.highlights} />
              <p className="text-[13px] text-gray-800 dark:text-neutral-200">{r.changeOn}</p>
              <p className="text-[13px] text-gray-800 dark:text-neutral-200">{r.lastWatched}</p>
              <AddedOn date={r.addedOn} by={r.addedBy} />
              <Toggle on={r.active} label={`${kind === "passed" ? "Watch" : "Track"} ${r.name}`} onChange={() => toggle(r.id)} />
            </div>
          ))
        ) : (
          <NoMatches noun="people" />
        )}
      </div>
      <Footer n={list.length} noun={kind === "passed" ? "signals" : "people"} />
    </>
  );
}

/** Passed Deals, Tracked Companies and Portfolio Companies. */
function CompaniesTab({ rows, setRows, kind }: { rows: TractionCompany[]; setRows: (r: TractionCompany[]) => void; kind: "passed" | "tracked" | "portfolio" }) {
  const [q, setQ] = useState("");
  const [user, setUser] = useState("");
  const [inactive, setInactive] = useState(false);
  const [mine, setMine] = useState(false);
  const users = useMemo(() => [...new Set(rows.map((r) => r.addedBy).filter(Boolean) as string[])].sort(), [rows]);
  const needle = q.trim().toLowerCase();
  const list = rows.filter(
    (r) =>
      (!needle || `${r.name} ${r.domain ?? ""}`.toLowerCase().includes(needle)) &&
      (!user || r.addedBy === user) &&
      (kind === "tracked" || inactive || r.active) &&
      (!mine || r.addedBy === ME),
  );
  const toggle = (id: string) => setRows(rows.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 pb-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search by name or domain..." />
        {kind === "passed" && <UserSelect value={user} onChange={setUser} users={users} />}
        {kind === "tracked" ? <Check label="My Tracked Companies" checked={mine} onChange={setMine} /> : <Check label="Show Inactive" checked={inactive} onChange={setInactive} />}
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-800">
        <Header grid={COMPANY_GRID} cols={["Company", "Location", "Highlights", "Signal date", "Watched on", "Added on", kind === "tracked" ? "Track" : "Status"]} />
        {list.length ? (
          list.map((r) => (
            <div key={r.id} data-traction-row={r.id} className={`${COMPANY_GRID} border-b border-gray-100 px-3 py-3 last:border-b-0 hover:bg-gray-50/70 dark:border-neutral-800 dark:hover:bg-neutral-900/60 ${r.active ? "" : "opacity-50"}`}>
              <div className="flex min-w-0 items-center gap-3">
                <CompanyLogo co={r} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[15px] font-medium text-gray-950 dark:text-neutral-50">
                    <span className="truncate">{r.name}</span>
                    {r.socials.map((s) => {
                      const Icon = SOCIAL_ICON[s];
                      return <Icon key={s} className="h-3.5 w-3.5 shrink-0 text-gray-700 dark:text-neutral-300" aria-label={s} />;
                    })}
                  </p>
                  <p className="truncate text-[13px] text-gray-500 dark:text-neutral-400" title={r.description}>
                    {r.description}
                  </p>
                </div>
              </div>
              <p className="truncate text-[13px] text-gray-800 dark:text-neutral-200">{r.location ?? <span className="text-gray-400">–</span>}</p>
              <Highlights items={r.highlights} />
              <p className="text-[13px] text-gray-800 dark:text-neutral-200">{r.signalDate ?? <span className="text-gray-400">–</span>}</p>
              <p className="text-[13px] text-gray-800 dark:text-neutral-200">{r.watchedOn}</p>
              <AddedOn date={r.addedOn} by={r.addedBy} />
              <Toggle on={r.active} label={`${kind === "tracked" ? "Track" : "Watch"} ${r.name}`} onChange={() => toggle(r.id)} />
            </div>
          ))
        ) : (
          <NoMatches noun="companies" />
        )}
      </div>
      <Footer n={list.length} noun="companies" />
    </>
  );
}

function OssTab() {
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 pb-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search by project name..." />
        <Check label="My Tracked OSS" checked={mine} onChange={setMine} />
      </div>
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <div className="relative mb-6 flex h-32 w-44 items-end justify-center" aria-hidden>
          <Laptop className="h-24 w-24 text-blue-500/80" strokeWidth={1.2} />
          <BarChart3 className="absolute top-0 right-2 h-12 w-12 text-gray-700 dark:text-neutral-300" strokeWidth={1.4} />
          <Search className="absolute top-6 right-12 h-9 w-9 text-red-400" strokeWidth={1.6} />
          <Star className="absolute top-3 left-3 h-7 w-7 text-amber-400" strokeWidth={1.6} />
          <GitFork className="absolute bottom-2 left-1 h-7 w-7 text-emerald-500" strokeWidth={1.6} />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-neutral-50">Start Tracking OSS Projects</h3>
        <p className="mt-2 max-w-[520px] text-sm leading-relaxed text-gray-500 dark:text-neutral-400">
          Keep an eye on open source projects that matter to you. Track their progress, monitor stars and forks, and stay updated on important developments.
        </p>
      </div>
    </>
  );
}

/** Traction, as in the live FirstSignal: passed and tracked people and companies, re-watched for changes. */
export function TractionView() {
  const [tab, setTab] = useState<Tab>("passed-signals");
  const [passedSignals, setPassedSignals] = useState(PASSED_SIGNALS);
  const [trackedPeople, setTrackedPeople] = useState(TRACKED_PEOPLE);
  const [passedDeals, setPassedDeals] = useState(PASSED_DEALS);
  const [trackedCompanies, setTrackedCompanies] = useState(TRACKED_COMPANIES);
  const [portfolio, setPortfolio] = useState(PORTFOLIO_COMPANIES);

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <nav className="mb-4 flex gap-8 overflow-x-auto border-b border-gray-200 dark:border-neutral-800" aria-label="Traction views">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 px-1 pb-3 text-[15px] whitespace-nowrap ${
              tab === t.id ? "border-blue-600 font-medium text-blue-600 dark:border-blue-400 dark:text-blue-400" : "border-transparent text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "passed-signals" && <PeopleTab key={tab} rows={passedSignals} setRows={setPassedSignals} kind="passed" />}
      {tab === "tracked-people" && <PeopleTab key={tab} rows={trackedPeople} setRows={setTrackedPeople} kind="tracked" />}
      {tab === "passed-deals" && <CompaniesTab key={tab} rows={passedDeals} setRows={setPassedDeals} kind="passed" />}
      {tab === "tracked-companies" && <CompaniesTab key={tab} rows={trackedCompanies} setRows={setTrackedCompanies} kind="tracked" />}
      {tab === "tracked-oss" && <OssTab />}
      {tab === "portfolio" && <CompaniesTab key={tab} rows={portfolio} setRows={setPortfolio} kind="portfolio" />}
    </div>
  );
}
