import type { FirmStage, Researcher } from "./types";

const DAY = 86_400_000;

export interface CirclingFirm {
  firm: string;
  stage: FirmStage;
  connections: number;
  researchers: number;
}

/** Funds with the most new connections to researchers in the last 7 days (angels left out). */
export function circlingFirms(rs: Researcher[], now = Date.now()): CirclingFirm[] {
  const by = new Map<string, CirclingFirm & { ids: Set<string> }>();
  for (const r of rs)
    for (const c of r.investor_connections) {
      if (c.firm_stage === "angel" || now - Date.parse(c.date) > 7 * DAY) continue;
      const f = by.get(c.firm) ?? { firm: c.firm, stage: c.firm_stage, connections: 0, researchers: 0, ids: new Set<string>() };
      f.connections++;
      f.ids.add(r.id);
      f.researchers = f.ids.size;
      by.set(c.firm, f);
    }
  return [...by.values()]
    .map(({ ids: _ids, ...f }) => f)
    .sort((a, b) => b.connections - a.connections || b.researchers - a.researchers || a.firm.localeCompare(b.firm));
}

