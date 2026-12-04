/**
 * Reads the Track dialog's paste box, one line at a time: a LinkedIn profile URL, an X handle or
 * profile URL, or a Sales Navigator search URL. Anything else is flagged invalid.
 */
export type ParsedLine =
  | { kind: "linkedin"; raw: string; name: string; slug: string }
  | { kind: "x"; raw: string; handle: string }
  | { kind: "salesnav"; raw: string }
  | { kind: "invalid"; raw: string };

const titleCase = (slug: string) =>
  slug
    .replace(/-[0-9a-f]{4,}$/i, "")
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

export function parseLine(line: string): ParsedLine | null {
  const raw = line.trim();
  if (!raw) return null;
  if (/linkedin\.com\/sales\//i.test(raw)) return { kind: "salesnav", raw };
  const li = raw.match(/linkedin\.com\/in\/([a-z0-9-]+)/i);
  if (li) return { kind: "linkedin", raw, slug: li[1], name: titleCase(li[1]) };
  const x = raw.match(/^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/?$/i) ?? raw.match(/^@([A-Za-z0-9_]{1,15})$/);
  if (x) return { kind: "x", raw, handle: x[1] };
  return { kind: "invalid", raw };
}

export function parseInput(text: string): ParsedLine[] {
  return text.split(/\n|,\s*/).map(parseLine).filter((l): l is ParsedLine => l !== null);
}
