import { AtSign, Link2, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ME, OWNERS } from "../../trackingHub/data";
import { parseInput, type ParsedLine } from "../../trackingHub/parseInput";
import { addWatched, idFor, type WatchedPerson } from "../watchStore";
import { Avatar } from "./common";
import { Field } from "./FormField";
import { inputClass } from "./formStyles";

function buttonLabel(ready: ParsedLine[]): string {
  const people = ready.filter((l) => l.kind !== "salesnav").length;
  const searches = ready.length - people;
  const parts = [people && `${people} ${people === 1 ? "person" : "people"}`, searches && `${searches} ${searches === 1 ? "search" : "searches"}`].filter(Boolean);
  return parts.length ? `Start watching ${parts.join(" + ")}` : "Start watching";
}

const COUNTRIES = ["Singapore", "Indonesia", "Vietnam", "Philippines", "Thailand", "Malaysia", "India", "Australia", "New Zealand", "United States", "Global"];

type Platform = "x" | "linkedin";
const platformOf = (line: ParsedLine): Platform | null => (line.kind === "x" ? "x" : line.kind === "linkedin" || line.kind === "salesnav" ? "linkedin" : null);
const TITLE_MAX = 100;

function nameFor(line: ParsedLine): string {
  return line.kind === "linkedin" ? line.name : line.kind === "x" ? `@${line.handle}` : line.raw;
}

/**
 * Scout's "Add people": the same fields as the live "Add New Source" dialog (source from, title,
 * owner, handles or a Sales Navigator search, country, and on LinkedIn the optional primary person
 * and company), with pasted links checked line by line.
 */
export function AddPeopleSheet({
  watched,
  lists,
  onClose,
  onDone,
}: {
  /** Who's already watched, by lower-case name and by id, per tab, to flag duplicates. */
  watched: { scout: Set<string> };
  lists: string[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [text, setText] = useState("");
  const [list, setList] = useState("");
  const [owner, setOwner] = useState(ME);
  const [country, setCountry] = useState("");
  const [tried, setTried] = useState(false);
  /** Scout asks where the people come from, like the live "Add New Source" dialog. */
  const [source, setSource] = useState<Platform>("x");
  const [sourceTouched, setSourceTouched] = useState(false);
  /** On LinkedIn, Scout takes either one Sales Navigator search URL or a list of profile URLs. */
  const [liKind, setLiKind] = useState<"search" | "profiles">("search");
  const [primaryPerson, setPrimaryPerson] = useState("");
  const [primaryCompany, setPrimaryCompany] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const scoutLinkedIn = source === "linkedin";
  const searchMode = scoutLinkedIn && liKind === "search";
  const parsed = searchMode ? parseInput(text).slice(0, 1) : parseInput(text);
  const personBad = scoutLinkedIn && !!primaryPerson.trim() && !/linkedin\.com\/in\/[a-z0-9-]+/i.test(primaryPerson);
  const companyBad = scoutLinkedIn && !!primaryCompany.trim() && !/linkedin\.com\/company\/[a-z0-9-]+/i.test(primaryCompany);

  function onPaste(next: string) {
    setText(next);
    // Pasted before choosing? Follow what was pasted.
    if (!sourceTouched) {
      const first = parseInput(next).find((l) => platformOf(l));
      if (first) {
        setSource(platformOf(first)!);
        if (first.kind !== "x") setLiKind(first.kind === "salesnav" ? "search" : "profiles");
      }
    }
  }

  const status = (line: ParsedLine) => {
    if (searchMode && line.kind !== "salesnav") return { ok: false, note: line.kind === "linkedin" ? "This is a profile link. Pick Profiles URLs above." : "Not a Sales Navigator search URL" };
    if (scoutLinkedIn && !searchMode && line.kind === "salesnav") return { ok: false, note: "This is a search link. Pick Search URL above." };
    if (line.kind === "invalid") return { ok: false, note: source === "x" ? "Not an X handle or profile link" : "Not a LinkedIn profile or Sales Navigator search" };
    if (platformOf(line) !== source)
      return { ok: false, note: `This is a ${platformOf(line) === "x" ? "Twitter/X" : "LinkedIn"} link. Switch Source from above to add it.` };
    if (line.kind === "salesnav") return { ok: true, note: "New results are added as they appear" };
    const id = idFor(line)!;
    const name = nameFor(line).toLowerCase();
    const inScout = watched.scout.has(id) || watched.scout.has(name);
    return inScout ? { ok: false, note: "Already in Scout" } : { ok: true, note: line.kind === "linkedin" ? "LinkedIn profile" : "X account" };
  };
  const ready = parsed.filter((l) => status(l).ok);
  const missing = {
    title: !list.trim(),
    handles: ready.length === 0,
    owner: !owner,
    country: !country,
    primary: personBad || companyBad,
  };
  const incomplete = Object.values(missing).some(Boolean);

  function submit() {
    setTried(true);
    if (incomplete) return;
    const now = new Date().toISOString();
    const listName = list.trim();
    const people: WatchedPerson[] = ready.flatMap((line): WatchedPerson[] => {
      const id = idFor(line);
      if (!id) return [];
      return [
        {
          id,
          name: nameFor(line),
          linkedin: line.kind === "linkedin" ? line.raw : undefined,
          xHandle: line.kind === "x" ? line.handle : undefined,
          scout: true,
          watcher: false,
          list: listName,
          owner,
          country,
          primaryPerson: primaryPerson.trim() || undefined,
          primaryCompany: primaryCompany.trim() || undefined,
          addedAt: now,
        },
      ];
    });
    const searches = ready
      .filter((l) => l.kind === "salesnav")
      .map((l, i) => ({ id: `s-${Date.now()}-${i}`, url: l.raw, list: listName, owner, country, primaryPerson: primaryPerson.trim() || undefined, primaryCompany: primaryCompany.trim() || undefined, addedAt: now, scout: true, watcher: false }));
    addWatched(people, searches);
    onDone(
      [people.length && `Watching ${people.length} ${people.length === 1 ? "person" : "people"} in Scout`, searches.length && `${searches.length} Sales Navigator ${searches.length === 1 ? "search" : "searches"} saved`]
        .filter(Boolean)
        .join(" · ") + ".",
    );
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/25" onClick={onClose} />
      <aside role="dialog" aria-label="Add people to Scout" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col bg-white shadow-2xl dark:bg-neutral-950">
        <header className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Add people to Scout</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">
              Get told when they change jobs, titles, headlines or bios on LinkedIn and X.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-neutral-100">Source from</p>
            <div className="mt-2 flex gap-5" role="radiogroup" aria-label="Source from">
              {(["x", "linkedin"] as const).map((p) => (
                <label key={p} className="flex cursor-pointer items-center gap-2 text-sm text-gray-800 dark:text-neutral-200">
                  <input
                    type="radio"
                    name="source"
                    checked={source === p}
                    onChange={() => {
                      setSource(p);
                      setSourceTouched(true);
                    }}
                    className="h-4 w-4 cursor-pointer accent-gray-950 dark:accent-neutral-100"
                  />
                  {p === "x" ? "Twitter/X" : "LinkedIn"}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <Field label="Title" error={tried && missing.title} hint={`${list.length}/${TITLE_MAX}`}>
              <input list="watch-lists" maxLength={TITLE_MAX} value={list} onChange={(e) => setList(e.target.value)} placeholder="e.g. APAC AI researchers" className={inputClass} />
              <datalist id="watch-lists">
                {lists.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </Field>
            <Field label="Owner" error={tried && missing.owner}>
              <select value={owner} onChange={(e) => setOwner(e.target.value)} className={inputClass}>
                {OWNERS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-neutral-800">
            {scoutLinkedIn && (
              <div className="flex gap-5" role="radiogroup" aria-label="LinkedIn source type">
                {(["search", "profiles"] as const).map((k) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 text-sm text-gray-800 dark:text-neutral-200">
                    <input type="radio" name="li-kind" checked={liKind === k} onChange={() => setLiKind(k)} className="h-4 w-4 cursor-pointer accent-gray-950 dark:accent-neutral-100" />
                    {k === "search" ? "Search URL" : "Profiles URLs"}
                  </label>
                ))}
              </div>
            )}
            <Field
              label={searchMode ? "Sales Navigator search URL" : source === "x" ? "Twitter/X handles" : "LinkedIn profile URLs"}
              error={tried && missing.handles && (parsed.length ? (searchMode ? "Paste a Sales Navigator search URL" : "Add at least one valid entry") : "Required")}
            >
              {searchMode ? (
                <input autoFocus value={text} onChange={(e) => onPaste(e.target.value)} placeholder="https://www.linkedin.com/sales/search/people?..." className={inputClass} />
              ) : (
                <textarea
                  autoFocus
                  rows={4}
                  value={text}
                  onChange={(e) => onPaste(e.target.value)}
                  placeholder={
                    source === "x"
                      ? "One per line. Examples:\nhttps://x.com/username_1\n@username_2"
                      : `One per line. Examples:\nhttps://www.linkedin.com/in/name-1\nhttps://www.linkedin.com/in/name-2`
                  }
                  className={`${inputClass} resize-y font-mono text-[13px]`}
                />
              )}
            </Field>
            {parsed.length > 0 && (
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-neutral-800 dark:border-neutral-800">
                {parsed.map((line, i) => {
                  const st = status(line);
                  const Icon = line.kind === "linkedin" ? Link2 : line.kind === "x" ? AtSign : line.kind === "salesnav" ? Search : X;
                  return (
                    <li key={i} className={`flex items-center gap-3 px-3 py-2 ${st.ok ? "" : "opacity-60"}`}>
                      {line.kind === "linkedin" || line.kind === "x" ? (
                        <Avatar name={nameFor(line)} size={28} />
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-neutral-800">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-gray-900 dark:text-neutral-100">{line.kind === "salesnav" ? "Sales Navigator search" : nameFor(line)}</span>
                        <span className={`block truncate text-xs ${st.ok ? "text-gray-500 dark:text-neutral-400" : "text-rose-600 dark:text-rose-400"}`}>{st.note}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <Field label="Country" error={tried && missing.country}>
              <select value={country} onChange={(e) => setCountry(e.target.value)} className={`${inputClass} ${country ? "" : "text-gray-400"}`}>
                <option value="">Select a country</option>
                {COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            {scoutLinkedIn && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Primary person URL (if applicable)" optional error={tried && personBad && "Use a linkedin.com/in/ link"}>
                  <input value={primaryPerson} onChange={(e) => setPrimaryPerson(e.target.value)} placeholder="https://www.linkedin.com/in/username" className={inputClass} />
                </Field>
                <Field label="Primary company URL (if applicable)" optional error={tried && companyBad && "Use a linkedin.com/company/ link"}>
                  <input value={primaryCompany} onChange={(e) => setPrimaryCompany(e.target.value)} placeholder="https://www.linkedin.com/company/acme" className={inputClass} />
                </Field>
              </div>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-gray-100 p-4 dark:border-neutral-800">
          <span className="text-xs text-gray-500 dark:text-neutral-400">{tried && incomplete ? "Fix the highlighted fields" : parsed.length ? `${ready.length} of ${parsed.length} ready` : "Fields marked * are required"}</span>
          <button
            type="button"
            onClick={submit}
            className="cursor-pointer rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-default disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900"
          >
            {buttonLabel(ready)}
          </button>
        </footer>
      </aside>
    </>
  );
}
