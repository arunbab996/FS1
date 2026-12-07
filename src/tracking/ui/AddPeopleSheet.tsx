import { AtSign, ChevronDown, Eye, Link2, Search, UserPen, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ME, OWNERS } from "../../trackingHub/data";
import { parseInput, type ParsedLine } from "../../trackingHub/parseInput";
import { addWatched, idFor, type WatchMode, type WatchedPerson } from "../watchStore";
import { Avatar } from "./common";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

function buttonLabel(ready: ParsedLine[]): string {
  const people = ready.filter((l) => l.kind !== "salesnav").length;
  const searches = ready.length - people;
  const parts = [people && `${people} ${people === 1 ? "person" : "people"}`, searches && `${searches} ${searches === 1 ? "search" : "searches"}`].filter(Boolean);
  return parts.length ? `Start watching ${parts.join(" + ")}` : "Start watching";
}

function nameFor(line: ParsedLine): string {
  return line.kind === "linkedin" ? line.name : line.kind === "x" ? `@${line.handle}` : line.raw;
}

/**
 * The quick way to start watching people: paste links or handles, pick Scout and/or Watcher, done.
 * Replaces Scout's Manage Source pages and Watcher's source setup.
 */
export function AddPeopleSheet({
  mode,
  watched,
  lists,
  onClose,
  onDone,
}: {
  mode: WatchMode;
  /** Who's already watched, by lower-case name and by id, per tab, to flag duplicates. */
  watched: { scout: Set<string>; watcher: Set<string> };
  lists: string[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [text, setText] = useState("");
  const [scout, setScout] = useState(mode === "scout");
  const [watcher, setWatcher] = useState(mode === "watcher");
  const [list, setList] = useState("");
  const [more, setMore] = useState(false);
  const [owner, setOwner] = useState(ME);
  const [country, setCountry] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const parsed = parseInput(text);
  const status = (line: ParsedLine) => {
    if (line.kind === "invalid") return { ok: false, note: "Not a LinkedIn link, X handle or Sales Navigator search" };
    if (line.kind === "salesnav") return { ok: true, note: "Sales Navigator search · new results are added as they appear" };
    const id = idFor(line)!;
    const name = nameFor(line).toLowerCase();
    const inScout = watched.scout.has(id) || watched.scout.has(name);
    const inWatcher = watched.watcher.has(id) || watched.watcher.has(name);
    const already = (!scout || inScout) && (!watcher || inWatcher);
    const where = [inScout && "Scout", inWatcher && "Watcher"].filter(Boolean).join(" and ");
    return already ? { ok: false, note: `Already watched in ${where}` } : { ok: true, note: where ? `Already in ${where}, adding the rest` : line.kind === "linkedin" ? "LinkedIn profile" : "X account" };
  };
  const ready = parsed.filter((l) => status(l).ok);
  const nothingPicked = !scout && !watcher;

  function submit() {
    const now = new Date().toISOString();
    const listName = list.trim() || "My watchlist";
    const people: WatchedPerson[] = ready.flatMap((line): WatchedPerson[] => {
      const id = idFor(line);
      if (!id) return [];
      return [
        {
          id,
          name: nameFor(line),
          linkedin: line.kind === "linkedin" ? line.raw : undefined,
          xHandle: line.kind === "x" ? line.handle : undefined,
          scout,
          watcher,
          list: listName,
          owner,
          country,
          addedAt: now,
        },
      ];
    });
    const searches = ready
      .filter((l) => l.kind === "salesnav")
      .map((l, i) => ({ id: `s-${Date.now()}-${i}`, url: l.raw, list: listName, owner, addedAt: now, scout, watcher }));
    addWatched(people, searches);
    const where = [scout && "Scout", watcher && "Watcher"].filter(Boolean).join(" and ");
    onDone(
      [people.length && `Watching ${people.length} ${people.length === 1 ? "person" : "people"} in ${where}`, searches.length && `${searches.length} Sales Navigator ${searches.length === 1 ? "search" : "searches"} saved`]
        .filter(Boolean)
        .join(" · ") + ".",
    );
  }

  const modeCard = (on: boolean, toggle: () => void, Icon: typeof Eye, title: string, hint: string) => (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className={`flex flex-1 cursor-pointer gap-3 rounded-xl border p-3 text-left transition-colors ${on ? "border-gray-900 bg-gray-50 dark:border-neutral-200 dark:bg-neutral-900" : "border-gray-200 hover:border-gray-300 dark:border-neutral-800"}`}
    >
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${on ? "bg-gray-950 text-white dark:bg-neutral-100 dark:text-neutral-900" : "bg-gray-100 text-gray-500 dark:bg-neutral-800"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span>
        <span className="block text-sm font-medium text-gray-950 dark:text-neutral-50">{title}</span>
        <span className="block text-xs text-gray-500 dark:text-neutral-400">{hint}</span>
      </span>
    </button>
  );

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/25" onClick={onClose} />
      <aside role="dialog" aria-label="Add people to watch" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col bg-white shadow-2xl dark:bg-neutral-950">
        <header className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Add people to watch</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">Paste links or handles. We'll work out the rest.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-neutral-100">1. Who</p>
            <textarea
              autoFocus
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"One per line, or separated by commas:\nlinkedin.com/in/priya-raman\n@nam_builds\na Sales Navigator search link"}
              className={`${inputClass} mt-2 resize-none font-mono text-[13px]`}
            />
            {parsed.length > 0 && (
              <ul className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-neutral-800 dark:border-neutral-800">
                {parsed.map((line, i) => {
                  const s = status(line);
                  const Icon = line.kind === "linkedin" ? Link2 : line.kind === "x" ? AtSign : line.kind === "salesnav" ? Search : X;
                  return (
                    <li key={i} className={`flex items-center gap-3 px-3 py-2 ${s.ok ? "" : "opacity-60"}`}>
                      {line.kind === "linkedin" || line.kind === "x" ? (
                        <Avatar name={nameFor(line)} size={28} />
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-neutral-800">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-gray-900 dark:text-neutral-100">{line.kind === "salesnav" ? "Sales Navigator search" : nameFor(line)}</span>
                        <span className={`block truncate text-xs ${s.ok ? "text-gray-500 dark:text-neutral-400" : "text-rose-600 dark:text-rose-400"}`}>{s.note}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-neutral-100">2. What to watch</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              {modeCard(scout, () => setScout((v) => !v), UserPen, "Profile changes", "Scout: new jobs, titles, headlines and bios on LinkedIn and X")}
              {modeCard(watcher, () => setWatcher((v) => !v), Eye, "Engagement", "Watcher: who they like, comment on and share on LinkedIn")}
            </div>
            {nothingPicked && <p className="mt-2 text-xs text-rose-600">Pick at least one.</p>}
          </div>

          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-neutral-100">
              3. Add to a list <span className="font-normal text-gray-400">(optional)</span>
            </p>
            <input list="watch-lists" value={list} onChange={(e) => setList(e.target.value)} placeholder="e.g. APAC AI researchers" className={`${inputClass} mt-2`} />
            <datalist id="watch-lists">
              {lists.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-gray-400">Pick one you have, or type a new name. Leave it blank for “My watchlist”.</p>
          </div>

          <div>
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="flex cursor-pointer items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-neutral-400">
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${more ? "rotate-180" : ""}`} />
              More options · owner {owner === ME ? "you" : owner}
              {country && ` · ${country}`}
            </button>
            {more && (
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                  Owner
                  <select value={owner} onChange={(e) => setOwner(e.target.value)} className={`${inputClass} mt-1`}>
                    {OWNERS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                  Country
                  <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Any" className={`${inputClass} mt-1`} />
                </label>
              </div>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-gray-100 p-4 dark:border-neutral-800">
          <span className="text-xs text-gray-500 dark:text-neutral-400">{parsed.length ? `${ready.length} of ${parsed.length} ready` : "Paste at least one link"}</span>
          <button
            type="button"
            onClick={submit}
            disabled={ready.length === 0 || nothingPicked}
            className="cursor-pointer rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-default disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900"
          >
            {buttonLabel(ready)}
          </button>
        </footer>
      </aside>
    </>
  );
}
