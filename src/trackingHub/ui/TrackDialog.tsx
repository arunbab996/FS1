import { AtSign, Link2, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ROLE_WATCH } from "../actions";
import { ME, OWNERS } from "../data";
import { parseInput, type ParsedLine } from "../parseInput";
import { allSources, type Ctx } from "../selectors";
import { addPeople, addSource } from "../store";
import type { Role, TrackedPerson, Watch } from "../types";
import { useHubUI } from "./context";
import { Switch } from "./shared";
import { primaryButton } from "./styles";

const CHIP: Record<ParsedLine["kind"], { label: string; style: string; icon: typeof Link2 }> = {
  linkedin: { label: "LinkedIn profile", style: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300", icon: Link2 },
  x: { label: "X handle", style: "bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200", icon: AtSign },
  salesnav: { label: "Sales Nav search", style: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300", icon: Search },
  invalid: { label: "Not recognised", style: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300", icon: X },
};

const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

/** One dialog to start tracking anyone: replaces Scout's and Watcher's Add Source pages. */
export function TrackDialog({ ctx, onClose, onDone }: { ctx: Ctx; onClose: () => void; onDone: () => void }) {
  const { toast } = useHubUI();
  const [text, setText] = useState("");
  const [role, setRole] = useState<Role>("talent");
  const [watch, setWatchState] = useState<Watch>(ROLE_WATCH.talent);
  const lists = [...new Set(allSources(ctx).filter((s) => s.type === "scout_list").map((s) => s.label))];
  const [list, setList] = useState(lists[0] ?? "");
  const [newList, setNewList] = useState("");
  const [owner, setOwner] = useState(ME);
  const [country, setCountry] = useState("");
  const parsed = parseInput(text);
  const valid = parsed.filter((p) => p.kind !== "invalid");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submit() {
    const listName = list === "__new" ? newList.trim() || "New list" : list;
    if (list === "__new" && !lists.includes(listName)) {
      addSource({ id: `src-${Date.now()}`, type: "scout_list", label: listName, owner, createdOn: new Date().toISOString() });
    }
    const now = new Date().toISOString();
    const people: TrackedPerson[] = valid.flatMap((line, i): TrackedPerson[] => {
      if (line.kind === "salesnav") {
        addSource({ id: `src-sn-${Date.now()}-${i}`, type: "sales_nav", label: `Sales Nav: ${listName}`, owner, createdOn: now });
        return [];
      }
      const name = line.kind === "linkedin" ? line.name : `@${line.handle}`;
      return [
        {
          id: `added-${line.kind === "linkedin" ? line.slug : line.handle.toLowerCase()}`,
          name,
          headline: line.kind === "linkedin" ? "Profile added from LinkedIn" : "Account added from X",
          location: country,
          country,
          linkedinUrl: line.kind === "linkedin" ? line.raw : undefined,
          xHandle: line.kind === "x" ? line.handle : undefined,
          roles: [role],
          watch,
          source: { type: "scout_list", label: listName },
          owner,
          addedOn: now,
          inFirstSignal: false,
        },
      ];
    });
    addPeople(people);
    const searches = valid.filter((l) => l.kind === "salesnav").length;
    toast(
      [people.length && `Tracking ${people.length} ${people.length === 1 ? "person" : "people"} as ${role === "talent" ? "Talent" : "Network"}`, searches && `${searches} Sales Nav ${searches === 1 ? "search" : "searches"} added`]
        .filter(Boolean)
        .join(" · ") + ".",
    );
    onDone();
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <div role="dialog" aria-label="Track people" className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[min(640px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl dark:bg-neutral-950">
        <header className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Track people</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">Add profiles, handles or a whole Sales Navigator search.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              autoFocus
              placeholder={"Paste LinkedIn URLs, X handles or a Sales Navigator search URL\nlinkedin.com/in/priya-raman\n@naminvests"}
              className={`${inputClass} resize-none font-mono text-[13px]`}
            />
            {parsed.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parsed.map((p, i) => {
                  const c = CHIP[p.kind];
                  const Icon = c.icon;
                  return (
                    <span key={i} title={p.raw} className={`inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${c.style}`}>
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="truncate">{p.kind === "linkedin" ? p.name : p.kind === "x" ? `@${p.handle}` : p.kind === "salesnav" ? c.label : p.raw}</span>
                      {p.kind !== "salesnav" && <span className="opacity-60">· {c.label}</span>}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-neutral-400">Role</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {([
                ["talent", "Talent", "Catch them making a move. We watch their profile."],
                ["network", "Network", "Borrow their attention. We watch who they follow and engage with."],
              ] as const).map(([value, label, hint]) => (
                <label key={value} className={`flex cursor-pointer gap-2.5 rounded-xl border p-3 ${role === value ? "border-gray-900 bg-gray-50 dark:border-neutral-200 dark:bg-neutral-900" : "border-gray-200 dark:border-neutral-800"}`}>
                  <input
                    type="radio"
                    name="role"
                    checked={role === value}
                    onChange={() => {
                      setRole(value);
                      setWatchState(ROLE_WATCH[value]);
                    }}
                    className="mt-0.5 accent-gray-900"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-950 dark:text-neutral-50">{label}</span>
                    <span className="block text-xs text-gray-500 dark:text-neutral-400">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-neutral-400">What to watch</p>
            <div className="mt-2 flex flex-wrap gap-4">
              {(["moves", "engagement", "follows"] as (keyof Watch)[]).map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm text-gray-700 capitalize dark:text-neutral-200">
                  <Switch checked={watch[k]} onChange={() => setWatchState({ ...watch, [k]: !watch[k] })} label={k} />
                  {k}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Add to list
              <select value={list} onChange={(e) => setList(e.target.value)} className={`${inputClass} mt-1`}>
                {lists.map((l) => <option key={l}>{l}</option>)}
                <option value="__new">New list…</option>
              </select>
              {list === "__new" && <input value={newList} onChange={(e) => setNewList(e.target.value)} placeholder="List name" className={`${inputClass} mt-1.5`} />}
            </label>
            <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Owner
              <select value={owner} onChange={(e) => setOwner(e.target.value)} className={`${inputClass} mt-1`}>
                {OWNERS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Country <span className="font-normal">(optional)</span>
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Singapore" className={`${inputClass} mt-1`} />
            </label>
          </div>
        </div>
        <footer className="flex items-center justify-between gap-3 border-t border-gray-100 p-4 dark:border-neutral-800">
          <span className="text-xs text-gray-500 dark:text-neutral-400">
            {valid.length ? `${valid.length} ready` : "Nothing to add yet"}
            {parsed.length > valid.length && ` · ${parsed.length - valid.length} not recognised`}
          </span>
          <button type="button" onClick={submit} disabled={valid.length === 0 || (list === "__new" && !newList.trim())} className={`${primaryButton} px-4 py-2 text-sm`}>
            Start tracking
          </button>
        </footer>
      </div>
    </>
  );
}
