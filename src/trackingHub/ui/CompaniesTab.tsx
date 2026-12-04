import { GitFork, Star } from "lucide-react";
import { useState } from "react";
import { BASE_EVENTS, ME } from "../data";
import { companies, type OwnerFilter } from "../selectors";
import type { CompanyTag } from "../types";
import { CompanyTile } from "../../tracking/ui/common";
import { TagChip } from "./FeedRows";

const TAGS: { id: CompanyTag | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tracked", label: "Tracked" },
  { id: "passed", label: "Passed" },
  { id: "portfolio", label: "Portfolio" },
  { id: "oss", label: "OSS" },
];

export function CompaniesTab({ owner }: { owner: OwnerFilter }) {
  const [tag, setTag] = useState<CompanyTag | "all">("all");
  const rows = companies().filter((c) => (tag === "all" || c.tag === tag) && (owner === "everyone" || c.owner === ME));
  return (
    <div className="mt-5">
      <div className="flex gap-1.5">
        {TAGS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTag(t.id)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${tag === t.id ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full min-w-[860px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs text-gray-400 dark:border-neutral-800 dark:text-neutral-500">
              <th className="w-[30%] py-2.5 pl-4 font-medium">Company</th>
              <th className="w-[100px] py-2.5 pr-3 pl-3 font-medium">Tag</th>
              <th className="w-[120px] py-2.5 pr-3 font-medium">Location</th>
              <th className="py-2.5 pr-3 font-medium">Highlights</th>
              <th className="w-[96px] py-2.5 pr-3 font-medium">Signal date</th>
              <th className="w-[100px] py-2.5 pr-4 font-medium">Owner</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const metrics = BASE_EVENTS.filter((e) => e.type === "company_metric" && e.companyId === c.id);
              return (
                <tr key={c.id} className="border-b border-gray-100 last:border-0 dark:border-neutral-800">
                  <td className="py-3 pl-4 pr-2">
                    <div className="flex items-center gap-2.5">
                      <CompanyTile name={c.name} size={32} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-neutral-100">{c.name}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{c.oss ? c.oss.repo : c.oneLiner}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-3 pl-3"><TagChip tag={c.tag} /></td>
                  <td className="truncate py-3 pr-3 text-xs text-gray-600 dark:text-neutral-300">{c.location}</td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap gap-1.5">
                      {c.oss && (
                        <span className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-700 dark:bg-neutral-800 dark:text-neutral-200">
                          <span className="inline-flex items-center gap-0.5"><Star className="h-3 w-3" />{c.oss.stars.toLocaleString()}</span>
                          <span className="inline-flex items-center gap-0.5"><GitFork className="h-3 w-3" />{c.oss.forks}</span>
                        </span>
                      )}
                      {metrics.map((e) => {
                        if (e.type !== "company_metric") return null;
                        const up = e.detail.deltaPct >= 0;
                        return (
                          <span key={e.id} className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${up ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"}`}>
                            {e.detail.metric} {up ? "+" : ""}{e.detail.deltaPct}% · {e.detail.windowMonths}m
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 pr-3 text-xs text-gray-500 dark:text-neutral-400">{new Date(c.signalDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                  <td className="truncate py-3 pr-4 text-xs text-gray-600 dark:text-neutral-300">{c.owner}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="py-12 text-center text-sm text-gray-500">No companies with this tag{owner === "me" ? " that you own" : ""}.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
