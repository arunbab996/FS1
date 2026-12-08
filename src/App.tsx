import { useCallback, useEffect, useMemo, useState } from "react";
import { useScheduler } from "./associate/jobs/useScheduler";
import { AssociateView } from "./associate/ui/AssociateView";
import { InvestorTrackingView } from "./tracking/ui/InvestorTrackingView";
import { ResearcherView } from "./researcher/ui/ResearcherView";
import { TrackingView } from "./trackingHub/ui/TrackingView";
import { FooterBar } from "./components/FooterBar";
import { InboxView } from "./components/InboxView";
import { InboxV2View } from "./components/InboxV2View";
import { ProfileSettings } from "./components/ProfileSettings";
import { ReportsView } from "./components/ReportsView";
import { Sidebar } from "./components/Sidebar";
import { SignalTable } from "./components/SignalTable";
import { SignalTile } from "./components/SignalTile";
import { TopBar, type ViewMode } from "./components/TopBar";
import { demoInboxInvestor } from "./data/inboxInvestor";
import type { NavView } from "./data/nav";
import { signals } from "./data/signals";
import type { InboxDecision } from "./types";
import {
  deriveFilterOptions,
  emptyFilters,
  signalMatchesFilters,
  signalMatchesSearch,
  type SavedSearch,
  type SignalFilters,
} from "./utils/signalFilters";

function App() {
  const [isDark, setIsDark] = useState(false);
  const [filters, setFilters] = useState<SignalFilters>(emptyFilters);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [activeSavedSearchId, setActiveSavedSearchId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<NavView>("equity-signals");
  const [showInboxSection, setShowInboxSection] = useState(false);
  const [showInboxV2, setShowInboxV2] = useState(false);
  const [showAssociate, setShowAssociate] = useState(() => {
    try {
      return localStorage.getItem("fs_show_associate") === "true";
    } catch {
      return false;
    }
  });
  const [showInvestorTracking, setShowInvestorTracking] = useState(() => {
    try {
      return localStorage.getItem("fs_show_investor_tracking") === "true";
    } catch {
      return false;
    }
  });
  const [showTracking, setShowTracking] = useState(() => {
    try {
      return localStorage.getItem("fs_show_tracking") === "true";
    } catch {
      return false;
    }
  });
  const [associateToast, setAssociateToast] = useState<string | null>(null);

  useEffect(() => {
    if (!associateToast) return;
    const t = setTimeout(() => setAssociateToast(null), 3200);
    return () => clearTimeout(t);
  }, [associateToast]);

  // Saved searches run on their schedules while the prototype is open (and catch up on load).
  const handleScheduledRuns = useCallback((results: { new_ids: string[] }[]) => {
    const fresh = results.reduce((sum, r) => sum + r.new_ids.length, 0);
    setAssociateToast(
      `${results.length} scheduled ${results.length === 1 ? "search" : "searches"} ran · ${fresh} new ${fresh === 1 ? "match" : "matches"}`,
    );
  }, []);
  useScheduler(showAssociate, handleScheduledRuns);
  const [inboxDecisions, setInboxDecisions] = useState<Record<string, InboxDecision>>({});

  const visibleSignals = useMemo(() => signals.filter((signal) => !signal.hidden), []);
  const filterOptions = useMemo(() => deriveFilterOptions(visibleSignals), [visibleSignals]);
  const results = visibleSignals.filter(
    (signal) => signalMatchesFilters(signal, filters) && signalMatchesSearch(signal, searchQuery),
  );

  // Manually editing/clearing filters leaves whatever saved-search tab was active, if any.
  function handleFiltersChange(next: SignalFilters) {
    setFilters(next);
    setActiveSavedSearchId(null);
  }

  function handleSelectAllTab() {
    setFilters(emptyFilters);
    setActiveSavedSearchId(null);
  }

  function handleSelectSavedSearch(search: SavedSearch) {
    setFilters(search.filters);
    setActiveSavedSearchId(search.id);
  }

  function handleSaveSearch(name: string) {
    const id = crypto.randomUUID();
    setSavedSearches((prev) => [...prev, { id, name, filters }]);
    setActiveSavedSearchId(id);
  }

  function handleDeleteSavedSearch(id: string) {
    setSavedSearches((prev) => prev.filter((s) => s.id !== id));
    setActiveSavedSearchId((current) => (current === id ? null : current));
  }

  function handleToggleShowInboxSection() {
    setShowInboxSection((prev) => {
      const next = !prev;
      if (!next) setActiveView("equity-signals");
      return next;
    });
  }

  function handleToggleShowInboxV2() {
    setShowInboxV2((prev) => {
      const next = !prev;
      setActiveView(next ? "inbox-v2" : "equity-signals");
      return next;
    });
  }

  function handleToggleShowAssociate() {
    setShowAssociate((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("fs_show_associate", String(next));
      } catch {
        // Storage unavailable: the toggle still works for this visit.
      }
      setActiveView(next ? "associate" : "equity-signals");
      return next;
    });
  }

  function handleToggleShowInvestorTracking() {
    setShowInvestorTracking((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("fs_show_investor_tracking", String(next));
      } catch {
        // Storage unavailable: the toggle still works for this visit.
      }
      setActiveView(next ? "investor-tracking" : "equity-signals");
      return next;
    });
  }

  function handleToggleShowTracking() {
    setShowTracking((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("fs_show_tracking", String(next));
      } catch {
        // Storage unavailable: the toggle still works for this visit.
      }
      setActiveView(next ? "tracking" : "equity-signals");
      return next;
    });
  }

  // A null decision clears it, returning the signal to the Inbox.
  function handleInboxDecide(ids: string[], decision: InboxDecision | null) {
    setInboxDecisions((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        if (decision) next[id] = decision;
        else delete next[id];
      }
      return next;
    });
  }

  function handleReviewSavedSearch(search: SavedSearch) {
    handleSelectSavedSearch(search);
    setActiveView("equity-signals");
  }

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="flex h-screen bg-[#eceef1] text-gray-900 dark:bg-neutral-950 dark:text-neutral-100">
        <Sidebar
          isDark={isDark}
          onToggleDark={() => setIsDark((v) => !v)}
          activeView={activeView}
          onSelectView={setActiveView}
          showInboxSection={showInboxSection}
          onToggleShowInboxSection={handleToggleShowInboxSection}
          showInboxV2={showInboxV2}
          onToggleShowInboxV2={handleToggleShowInboxV2}
          showAssociate={showAssociate}
          onToggleShowAssociate={handleToggleShowAssociate}
          showInvestorTracking={showInvestorTracking}
          onToggleShowInvestorTracking={handleToggleShowInvestorTracking}
          showTracking={showTracking}
          onToggleShowTracking={handleToggleShowTracking}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {activeView === "tracking" ? (
            <TrackingView />
          ) : activeView === "researcher" ? (
            <ResearcherView />
          ) : activeView === "investor-tracking" ? (
            <InvestorTrackingView />
          ) : activeView === "associate" ? (
            <AssociateView toast={associateToast} onToast={setAssociateToast} />
          ) : activeView === "inbox-v2" ? (
            <InboxV2View signals={visibleSignals} onOpenFullInbox={() => setActiveView("inbox")} />
          ) : activeView === "inbox" ? (
            <InboxView
              investor={demoInboxInvestor}
              signals={visibleSignals}
              savedSearches={savedSearches}
              decisions={inboxDecisions}
              onDecide={handleInboxDecide}
              onReviewSavedSearch={handleReviewSavedSearch}
              onGoToEquitySignals={() => setActiveView("equity-signals")}
            />
          ) : activeView === "reports" ? (
            <ReportsView />
          ) : activeView === "profile" ? (
            <ProfileSettings />
          ) : (
            <>
              <TopBar
                filters={filters}
                onFiltersChange={handleFiltersChange}
                filterOptions={filterOptions}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                savedSearches={savedSearches}
                activeSavedSearchId={activeSavedSearchId}
                onSaveSearch={handleSaveSearch}
                onDeleteSavedSearch={handleDeleteSavedSearch}
                onSelectAllTab={handleSelectAllTab}
                onSelectSavedSearch={handleSelectSavedSearch}
              />

              <main id="main-scroll" className="flex-1 overflow-y-auto px-6 py-4">
                {results.length > 0 ? (
                  viewMode === "table" ? (
                    <SignalTable signals={results} />
                  ) : (
                    <div className="flex flex-col gap-2">
                      {results.map((signal) => (
                        <SignalTile key={signal.id} signal={signal} />
                      ))}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
                    <p className="text-sm font-medium text-gray-700 dark:text-neutral-200">
                      No signals match your search or filters
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectAllTab();
                        setSearchQuery("");
                      }}
                      className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Clear search and filters
                    </button>
                  </div>
                )}
              </main>
            </>
          )}

          {activeView !== "reports" && activeView !== "profile" && activeView !== "inbox-v2" && activeView !== "associate" && activeView !== "investor-tracking" && activeView !== "tracking" && activeView !== "researcher" && (
            <FooterBar />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
