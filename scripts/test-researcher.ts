/** Checks the Researcher heat score, bands, Team forming and loader. Run: npm run test:researcher */
import assert from "node:assert/strict";
import { BY_ID, RESEARCHERS, loadResearchers } from "../src/researcher/load";
import { decay, heatMap, heatOf, teamFormingWith, whyNow } from "../src/researcher/heat";
import type { Researcher } from "../src/researcher/types";

const DAY = 86_400_000;
const now = Date.now();

// Decay: full weight to day 14, linear to 0 at day 30.
assert.equal(decay(0), 1);
assert.equal(decay(14), 1);
assert.equal(decay(22), 0.5);
assert.equal(decay(30), 0);
assert.equal(decay(45), 0);

// Weights.
const base: Researcher = { ...RESEARCHERS[0], investor_connections: [], signals: [] };
const at = (d: number) => new Date(now - d * DAY).toISOString();
assert.equal(heatOf({ ...base, investor_connections: [{ investor_name: "A", firm: "Antler", firm_stage: "pre_seed", platform: "linkedin", date: at(2) }] }, now).score, 10);
assert.equal(heatOf({ ...base, investor_connections: [{ investor_name: "A", firm: "X", firm_stage: "series_a", platform: "x", date: at(22) }] }, now).score, 2);
assert.equal(heatOf({ ...base, signals: [{ type: "title_change", date: at(1), detail: 'Headline changed to "Building something new"' }] }, now).score, 15);
assert.equal(heatOf({ ...base, signals: [{ type: "title_change", date: at(1), detail: 'Headline changed to "Senior Lecturer"' }] }, now).score, 0);
assert.equal(heatOf({ ...base, signals: [{ type: "joined_accelerator", date: at(1), detail: "Joined EF" }, { type: "left_institution", date: at(1), detail: "Left NUS" }] }, now).score, 32);
const capped = heatOf({ ...base, signals: Array.from({ length: 8 }, () => ({ type: "joined_accelerator" as const, date: at(1), detail: "x" })) }, now);
assert.equal(capped.score, 100);
assert.ok(capped.raw > 100);

// Breakdown always sums to the score (before rounding/cap).
const heats = heatMap(RESEARCHERS, now);
for (const r of RESEARCHERS) {
  const h = heats.get(r.id)!;
  assert.equal(h.score, Math.min(100, Math.round(h.parts.reduce((n, p) => n + p.points, 0))));
}

// Dataset shape.
assert.ok(RESEARCHERS.length >= 40, "about 40 researchers");
const bands = { Hot: 0, Warm: 0, Cool: 0 };
for (const h of heats.values()) bands[h.band]++;
console.log("bands", bands);
assert.ok(bands.Hot >= 3 && bands.Warm >= 5);

// At least two Team forming pairs.
const pairs = new Set<string>();
for (const r of RESEARCHERS) for (const co of teamFormingWith(r, heats, BY_ID)) pairs.add([r.id, co.id].sort().join("+"));
console.log("team forming pairs", [...pairs]);
assert.ok(pairs.size >= 2);

// Titles are never paper titles.
const paperTitles = new Set(RESEARCHERS.flatMap((r) => r.top_papers.map((p) => p.title)));
for (const r of RESEARCHERS) assert.ok(!paperTitles.has(r.title) && !paperTitles.has(r.affiliation.name), r.name);

// A plain array (real export) loads as-is, no date shift.
const plain = loadResearchers([{ name: "Test Person", last_checked_at: "2025-01-01T00:00:00Z", signals: [{ type: "bogus" }, { type: "grant", date: "2025-01-01T00:00:00Z", detail: "g" }] }]);
assert.equal(plain.length, 1);
assert.equal(plain[0].last_checked_at, "2025-01-01T00:00:00.000Z");
assert.equal(plain[0].signals.length, 1);

for (const r of RESEARCHERS.filter((x) => heats.get(x.id)!.band !== "Cool").slice(0, 4)) console.log(heats.get(r.id)!.score, r.name, "|", whyNow(r, now));
console.log("researcher tests passed");
