import { Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTracking } from "../../tracking/store";
import { NewsFeed } from "../../tracking/ui/NewsFeed";
import { RadarView } from "../../tracking/ui/RadarView";
import { headerCounts, type Ctx, type OwnerFilter, type Range } from "../selectors";
import { useHub } from "../store";
import { ActivityTab } from "./ActivityTab";
import { CompaniesTab } from "./CompaniesTab";
import { HubUIContext, type DrawerRequest } from "./context";
import { PeopleTab } from "./PeopleTab";
import { PersonDrawer } from "./PersonDrawer";
import { Segmented } from "./shared";
import { primaryButton } from "./styles";
import { TrackDialog } from "./TrackDialog";

type Tab = "activity" | "people" | "companies" | "news" | "radar";

const TABS: { id: Tab; label: string }[] = [
  { id: "activity", label: "Activity" },
  { id: "people", label: "People" },
  { id: "companies", label: "Companies" },
  { id: "news", label: "News" },
  { id: "radar", label: "Radar" },
];

/**
 * Tracking: Traction, Scout, Watcher and Investor Tracking in one place. Everyone is a tracked
 * entity with events; selectors.ts decides what matters. Demo data only, nothing is saved.
 */
export function TrackingView() {
  const hub = useHub();
  const prefs = useTracking();
  const ctx: Ctx = useMemo(() => ({ hub, prefs }), [hub, prefs]);
  const [tab, setTab] = useState<Tab>("activity");
  const [owner, setOwner] = useState<OwnerFilter>("everyone");
  const [range, setRange] = useState<Range>("7d");
  const [drawer, setDrawer] = useState<DrawerRequest | null>(null);
  const [trackOpen, setTrackOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  useEffect(() => {
    if (!toastText) return;
    const t = setTimeout(() => setToastText(null), 3400);
    return () => clearTimeout(t);
  }, [toastText]);

  const ui = useMemo(() => ({ openDrawer: (req: DrawerRequest) => setDrawer(req), toast: (text: string) => setToastText(text) }), []);
  const closeDrawer = useCallback(() => setDrawer(null), []);
  const counts = headerCounts(ctx, range, owner);

  return (
    <HubUIContext.Provider value={ui}>
      <main className="relative flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-950">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_15%_0%,rgba(147,197,253,0.18),transparent),radial-gradient(50%_100%_at_85%_0%,rgba(196,181,253,0.16),transparent)]" />
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1040px] px-8 pt-8 pb-16">
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-[26px] font-medium tracking-tight text-gray-950 dark:text-neutral-50">Tracking</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">Everyone and everything you're keeping an eye on, in one place.</p>
              </div>
              <button type="button" onClick={() => setTrackOpen(true)} className={`${primaryButton} px-4 py-2 text-sm`}>
                <Plus className="h-4 w-4" /> Track
              </button>
            </header>

            <p className="mt-4 text-sm text-gray-500 dark:text-neutral-400">
              Tracking <span className="font-medium text-gray-900 dark:text-neutral-100">{counts.people} people</span> · {counts.companies} companies · {counts.updatesThisWeek} updates this week ·{" "}
              <span className="font-medium text-gray-900 dark:text-neutral-100">{counts.worthALook} worth a look</span>
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-neutral-800">
              <nav className="flex gap-6">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`-mb-px cursor-pointer border-b-2 pb-3 text-sm ${tab === t.id ? "border-gray-950 font-medium text-gray-950 dark:border-neutral-100 dark:text-neutral-50" : "border-transparent text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
              {tab !== "news" && tab !== "radar" && (
                <div className="flex items-center gap-2 pb-2">
                  <Segmented size="sm" value={owner} onChange={setOwner} options={[{ value: "me", label: "Me" }, { value: "everyone", label: "Everyone" }]} />
                  {tab === "activity" && (
                    <Segmented size="sm" value={range} onChange={setRange} options={[{ value: "today", label: "Today" }, { value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }]} />
                  )}
                </div>
              )}
            </div>

            {tab === "activity" && <ActivityTab ctx={ctx} range={range} owner={owner} active={!drawer && !trackOpen} />}
            {tab === "people" && <PeopleTab ctx={ctx} owner={owner} />}
            {tab === "companies" && <CompaniesTab owner={owner} />}
            {tab === "news" && (
              <div className="-mx-8 mt-2">
                <NewsFeed onOpenProfile={(id) => setDrawer({ fsPersonId: id })} onManage={() => setTab("people")} />
              </div>
            )}
            {tab === "radar" && (
              <div className="-mx-8 mt-6">
                <RadarView onOpenProfile={(id) => setDrawer({ fsPersonId: id })} />
              </div>
            )}

            {(tab === "activity" || tab === "people" || tab === "companies") && (
              <p className="mt-10 text-xs text-gray-400 dark:text-neutral-500">Demo data, invented for the prototype: people, companies and activity are made up, and changes here aren't saved.</p>
            )}
          </div>
        </div>

        {toastText && (
          <div role="status" className="pointer-events-none fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-gray-950 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-900">
            {toastText}
          </div>
        )}
        <PersonDrawer ctx={ctx} request={drawer} onClose={closeDrawer} />
        {trackOpen && (
          <TrackDialog
            ctx={ctx}
            onClose={() => setTrackOpen(false)}
            onDone={() => {
              setTrackOpen(false);
              setTab("people");
            }}
          />
        )}
      </main>
    </HubUIContext.Provider>
  );
}
