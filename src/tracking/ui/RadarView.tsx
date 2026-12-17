import { ChevronDown, Radar, Search } from "lucide-react";
import { useState } from "react";
import { useAssociateDb } from "../../associate/db/store";
import { newsMoney } from "../news";
import { MISS_META, median, radarRows, weeks, type MissKind, type RadarRow } from "../radar";
import { Avatar, CompanyTile, FirmLogo } from "./common";

const DAY = 86_400_000;

type SortKey = "round" | "raised" | "flagged";

const fullDate = (t: number | string) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function ago(t: number | string): string {
  const days = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / DAY));
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

/** When FirstSignal first flagged the founder, or undefined if we never had them. */
const flaggedAt = (r: RadarRow) => (r.weFlaggedDaysBefore === undefined ? undefined : new Date(r.deal.at).getTime() - r.weFlaggedDaysBefore * DAY);
const engagedAt = (r: RadarRow) => (r.firmEngagedDaysBefore === undefined ? undefined : new Date(r.deal.at).getTime() - r.firmEngagedDaysBefore * DAY);

const GRID = "grid grid-cols-[minmax(0,1fr)_116px_128px_136px_100px_104px_124px] items-center gap-x-3 px-4";

function Head() {
  return (
    <div className={`${GRID} h-10 border-b border-gray-200 bg-gray-50 text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400`}>
      <span>Company</span>
      <span className="text-right">Raised</span>
      <span>Led by</span>
      <span>Founder</span>
      <span>We flagged</span>
      <span>Fund engaged</span>
      <span>Why we missed</span>
    </div>
  );
}

/** A date with how long before the round it was, or a muted dash. */
function DateCell({ at, before, tone }: { at?: number; before?: number; tone: string }) {
  if (at === undefined || before === undefined) return <span className="text-[13px] text-gray-400 dark:text-neutral-500">—</span>;
  return (
    <div className="min-w-0">
      <p className="truncate text-[13px] text-gray-800 tabular-nums dark:text-neutral-200" title={fullDate(at)}>{new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
      <p className={`truncate text-xs ${tone}`}>{weeks(before)} before</p>
    </div>
  );
}

function Row({ r, onOpenProfile }: { r: RadarRow; onOpenProfile: (id: string) => void }) {
  const meta = MISS_META[r.miss];
  const company = r.deal.company ?? r.deal.headline;
  return (
    <div className={`${GRID} min-h-[64px] py-2.5 hover:bg-gray-50/70 dark:hover:bg-neutral-800/40`}>
      <div className="flex min-w-0 items-center gap-3">
        <CompanyTile name={company} size={36} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{company}</p>
          <p className="truncate text-xs text-gray-500 dark:text-neutral-400" title={r.deal.summary}>
            {r.deal.summary}
          </p>
        </div>
      </div>

      <div className="min-w-0 text-right">
        <p className="text-sm font-semibold text-gray-950 tabular-nums dark:text-neutral-50">{r.deal.amountUsdM !== undefined ? newsMoney(r.deal.amountUsdM) : "—"}</p>
        <p className="truncate text-xs" title={fullDate(r.deal.at)}>
          <span className="font-medium text-violet-600 dark:text-violet-300">{r.deal.round ?? "Round"}</span>
          <span className="text-gray-500 dark:text-neutral-400"> · {new Date(r.deal.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
        </p>
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <FirmLogo firm={r.firm} size={24} />
        <span className="truncate text-[13px] text-gray-800 dark:text-neutral-200">{r.firm.name}</span>
      </div>

      {r.founder ? (
        <button type="button" onClick={() => onOpenProfile(r.founder!.id)} className="flex min-w-0 cursor-pointer items-center gap-2 text-left">
          <Avatar name={r.founder.name} size={24} />
          <span className="truncate text-[13px] text-gray-800 hover:underline dark:text-neutral-200">{r.founder.name}</span>
        </button>
      ) : (
        <span className="text-[13px] text-gray-400 dark:text-neutral-500">Not in FirstSignal</span>
      )}

      <DateCell at={flaggedAt(r)} before={r.weFlaggedDaysBefore} tone="text-blue-600 dark:text-blue-400" />
      <DateCell at={engagedAt(r)} before={r.firmEngagedDaysBefore} tone="text-gray-500 dark:text-neutral-400" />

      <div className="min-w-0">
        <span className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.tone}`}>{meta.label}</span>
        <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-neutral-400" title={r.metOn ? `Met ${fullDate(r.metOn)}` : undefined}>
          {r.metOn ? `Met ${ago(r.metOn)}` : r.miss === "saw-no-action" ? "Nobody reached out" : "Coverage gap"}
        </p>
      </div>
    </div>
  );
}

export function RadarView({ onOpenProfile }: { onOpenProfile: (personId: string) => void }) {
  useAssociateDb();
  const [filter, setFilter] = useState<MissKind | "all">("all");
  const [sort, setSort] = useState<SortKey>("round");
  const [q, setQ] = useState("");
  const rows = radarRows();
  const counts: Record<MissKind, number> = { "never-saw": 0, "saw-no-action": 0, "met-lost": 0 };
  for (const r of rows) counts[r.miss] += 1;

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => filter === "all" || r.miss === filter)
    .filter((r) => !needle || `${r.deal.company ?? ""} ${r.firm.name} ${r.founder?.name ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === "raised") return (b.deal.amountUsdM ?? -1) - (a.deal.amountUsdM ?? -1);
      if (sort === "flagged") return (b.weFlaggedDaysBefore ?? -1) - (a.weFlaggedDaysBefore ?? -1);
      return new Date(b.deal.at).getTime() - new Date(a.deal.at).getTime();
    });

  const ourLead = median(rows.flatMap((r) => (r.weFlaggedDaysBefore !== undefined ? [r.weFlaggedDaysBefore] : [])));
  const theirLead = median(rows.flatMap((r) => (r.firmEngagedDaysBefore !== undefined ? [r.firmEngagedDaysBefore] : [])));
  const capital = rows.reduce((sum, r) => sum + (r.deal.amountUsdM ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-16">
      <div className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900">
          <Radar className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-medium text-gray-950 dark:text-neutral-50">Radar</p>
          <p className="mt-0.5 text-sm text-gray-600 dark:text-neutral-300">
            Every time another fund backs an APAC startup, we check if we&rsquo;d seen that founder. Then we learn why we missed it: we never saw them, we saw them but didn&rsquo;t act, or we met them and lost.
          </p>
        </div>
      </div>

      <p className="mt-6 text-sm text-gray-500 dark:text-neutral-400">
        <span className="font-medium text-gray-900 dark:text-neutral-100">{rows.length} rounds</span> other funds led in the last 30 days · {newsMoney(capital)} raised
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {(Object.keys(MISS_META) as MissKind[]).map((kind) => {
          const meta = MISS_META[kind];
          const share = rows.length ? Math.round((counts[kind] / rows.length) * 100) : 0;
          const active = filter === kind;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => setFilter(active ? "all" : kind)}
              className={`cursor-pointer rounded-2xl border p-4 text-left transition-colors ${
                active ? "border-gray-900 bg-gray-50 dark:border-neutral-200 dark:bg-neutral-800" : "border-gray-200 bg-white hover:border-gray-300 dark:border-neutral-800 dark:bg-neutral-900"
              }`}
            >
              <p className="text-xs text-gray-500 dark:text-neutral-400">{meta.gap}</p>
              <p className="mt-1 text-sm font-medium text-gray-950 dark:text-neutral-50">{meta.label}</p>
              <p className="mt-2 text-2xl font-medium tracking-tight text-gray-950 dark:text-neutral-50">
                {counts[kind]} <span className="text-sm font-normal text-gray-400">· {share}%</span>
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-800">
                <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${share}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      {ourLead !== undefined && theirLead !== undefined && (
        <div className="mt-3 rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:bg-neutral-900 dark:text-neutral-300">
          We flag founders a median of <span className="font-medium text-blue-600 dark:text-blue-400">{weeks(ourLead)}</span> before the round. Winning funds first engaged a median of{" "}
          <span className="font-medium text-gray-950 dark:text-neutral-50">{weeks(theirLead)}</span> before. {ourLead >= theirLead ? "We usually see founders first; the gap is acting on it." : "Winning funds usually get there first; earlier signals would close the gap."}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-gray-950 dark:text-neutral-50">
          {filter === "all" ? "Deals we missed" : MISS_META[filter].label}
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
        <label className="relative flex w-[260px] items-center">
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

      <div className="mt-3 overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="min-w-[980px]">
          <Head />
          <div className="divide-y divide-gray-100 dark:divide-neutral-800">
            {shown.map((r) => (
              <Row key={r.deal.id} r={r} onOpenProfile={onOpenProfile} />
            ))}
          </div>
          {shown.length === 0 && <p className="px-5 py-10 text-center text-sm text-gray-500 dark:text-neutral-400">No deals match.</p>}
        </div>
      </div>
      <p className="mt-3 text-xs text-gray-400 dark:text-neutral-500">
        Demo data: rounds, meetings and each fund&rsquo;s first touch are invented for the prototype. Live, they&rsquo;d come from round announcements, the CRM and intro and follow activity.
      </p>
    </div>
  );
}
