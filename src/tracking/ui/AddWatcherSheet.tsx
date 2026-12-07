import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { ME, OWNERS } from "../../trackingHub/data";
import { parseLine } from "../../trackingHub/parseInput";
import { addWatched, idFor } from "../watchStore";
import { Field } from "./FormField";
import { inputClass } from "./formStyles";

const PROJECT_TYPES = ["Ecosystem", "Lyra"];

/**
 * Watcher's "Add people": one person at a time, with the same fields as the live "Add New Source"
 * dialog (name, owner, LinkedIn URL, project type and source). The name fills in from the URL.
 */
export function AddWatcherSheet({ watched, onClose, onDone }: { watched: Set<string>; onClose: () => void; onDone: (message: string, close: boolean) => void }) {
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [owner, setOwner] = useState(ME);
  const [url, setUrl] = useState("");
  const [projectType, setProjectType] = useState("");
  const [origin, setOrigin] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const line = parseLine(url);
  const profile = line?.kind === "linkedin" ? line : null;
  const id = profile ? idFor(profile)! : "";
  const already = !!profile && (watched.has(id) || watched.has((name.trim() || profile.name).toLowerCase()));
  const urlError = !url.trim() ? "Required" : !profile ? "Use a linkedin.com/in/ profile link" : already ? "Already in Watcher" : "";
  const missing = { name: !name.trim(), owner: !owner, url: !!urlError, projectType: !projectType, origin: !origin.trim() };
  const incomplete = Object.values(missing).some(Boolean);

  function reset() {
    setName("");
    setNameTouched(false);
    setUrl("");
    setTried(false);
  }

  function submit(again: boolean) {
    setTried(true);
    if (incomplete || !profile) return;
    const who = name.trim();
    addWatched([
      {
        id,
        name: who,
        linkedin: url.trim(),
        scout: false,
        watcher: true,
        list: projectType,
        owner,
        country: "",
        projectType,
        origin: origin.trim(),
        addedAt: new Date().toISOString(),
      },
    ]);
    if (again) {
      reset();
      onDone(`Watching ${who} in Watcher. Add the next one.`, false);
    } else onDone(`Watching ${who} in Watcher.`, true);
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/25" onClick={onClose} />
      <aside role="dialog" aria-label="Add a person to Watcher" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col bg-white shadow-2xl dark:bg-neutral-950">
        <header className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-lg font-medium text-gray-950 dark:text-neutral-50">Add a person to Watcher</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-neutral-400">See who they like, comment on and share on LinkedIn.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <Field label="Name" error={tried && missing.name}>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameTouched(true);
                }}
                placeholder="Enter person name"
                className={inputClass}
              />
            </Field>
            <Field label="Owner" error={tried && missing.owner}>
              <select value={owner} onChange={(e) => setOwner(e.target.value)} className={inputClass}>
                {OWNERS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-neutral-100">Source from</p>
            <label className="mt-2 flex items-center gap-2 text-sm text-gray-800 dark:text-neutral-200">
              <input type="radio" checked readOnly className="h-4 w-4 accent-gray-950 dark:accent-neutral-100" />
              LinkedIn
            </label>
          </div>

          <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-neutral-800">
            <Field label="LinkedIn URL" error={tried && urlError}>
              <input
                autoFocus
                value={url}
                onChange={(e) => {
                  const next = e.target.value;
                  setUrl(next);
                  const parsed = parseLine(next);
                  // Fill the name from the profile link until it's been typed by hand.
                  if (!nameTouched && parsed?.kind === "linkedin") setName(parsed.name);
                }}
                placeholder="https://linkedin.com/in/username"
                className={inputClass}
              />
            </Field>
            {!tried && already && <p className="-mt-2 text-[11px] text-rose-600">Already in Watcher</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Project type" error={tried && missing.projectType}>
                <select value={projectType} onChange={(e) => setProjectType(e.target.value)} className={`${inputClass} ${projectType ? "" : "text-gray-400"}`}>
                  <option value="">Select a project</option>
                  {PROJECT_TYPES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Source" error={tried && missing.origin}>
                <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Square Peg, Lightspeed" className={inputClass} />
              </Field>
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-gray-100 p-4 dark:border-neutral-800">
          <span className="text-xs text-gray-500 dark:text-neutral-400">{tried && incomplete ? "Fix the highlighted fields" : "Fields marked * are required"}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => submit(true)} className="cursor-pointer rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800">
              Add and next
            </button>
            <button type="button" onClick={() => submit(false)} className="cursor-pointer rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-900">
              Start watching
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}
