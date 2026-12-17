import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { newsMoney } from "../news";
import { weeks, type RadarRow } from "../radar";

const DAY = 86_400_000;
const DURATION = 2200;

const cartoon = (seed: string) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}&scale=110&translateY=4`;

type Stage = "unseen" | "flagged" | "met";
type Kind = "flagged" | "met" | "fund" | "round";

interface Milestone {
  kind: Kind;
  at: number;
  title: string;
  /** Up (label above the line) or down. */
  up: boolean;
}

/** Colour of a stop on the line, and of the stretch after it, by where we stood with the founder. */
const DOT: Record<Kind, string> = {
  flagged: "border-blue-500",
  met: "border-emerald-500",
  fund: "border-gray-500 dark:border-neutral-400",
  round: "border-violet-500",
};
const DATE_TONE: Record<Kind, string> = {
  flagged: "text-blue-600 dark:text-blue-400",
  met: "text-emerald-600 dark:text-emerald-400",
  fund: "text-gray-500 dark:text-neutral-400",
  round: "text-violet-600 dark:text-violet-300",
};
/** The stretch of line after a point: solid while we were on it, dashed once we'd let it go. */
const SEGMENT: Record<Stage, { color: string; dashed: boolean }> = {
  unseen: { color: "#9ca3af", dashed: false },
  flagged: { color: "#3b82f6", dashed: false },
  met: { color: "#10b981", dashed: false },
};
const LOST: Record<Stage, string> = {
  unseen: "#f59e0b",
  flagged: "#f97316",
  met: "#f43f5e",
};

const shortDate = (t: number) =>
  new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function milestones(row: RadarRow): Milestone[] {
  const round = new Date(row.deal.at).getTime();
  const list: Omit<Milestone, "up">[] = [];
  if (row.weFlaggedDaysBefore !== undefined)
    list.push({
      kind: "flagged",
      at: round - row.weFlaggedDaysBefore * DAY,
      title: "We flagged them",
    });
  if (row.metOn)
    list.push({
      kind: "met",
      at: new Date(row.metOn).getTime(),
      title: "We met them",
    });
  if (row.firmEngagedDaysBefore !== undefined)
    list.push({
      kind: "fund",
      at: round - row.firmEngagedDaysBefore * DAY,
      title: `${row.firm.name} engaged`,
    });
  list.push({
    kind: "round",
    at: round,
    title: `Raised ${row.deal.round ?? "round"}${row.deal.amountUsdM !== undefined ? ` · ${newsMoney(row.deal.amountUsdM)}` : ""}`,
  });
  return list
    .sort((a, b) => a.at - b.at || (a.kind === "round" ? 1 : -1))
    .map((m, i, all) => ({ ...m, up: (all.length - 1 - i) % 2 === 1 }));
}

/** Spread the stops by time, keeping at least a little room between neighbours. */
function layout(ms: Milestone[]): number[] {
  const start = ms[0].at;
  const span = Math.max(ms[ms.length - 1].at - start, DAY);
  const xs = ms.map((m) => 6 + ((m.at - start) / span) * 88);
  for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + 14);
  const over = xs[xs.length - 1] - 94;
  if (over > 0)
    for (let i = xs.length - 1; i >= 0; i--)
      xs[i] = Math.min(xs[i], 94 - (xs.length - 1 - i) * 14);
  return xs;
}

/**
 * The deal as a story on one line: when we flagged the founder, when we met them, when the winning
 * fund engaged and when they raised. It draws itself left to right; the founder walks to the round.
 */
export function RadarJourney({ row }: { row: RadarRow }) {
  const ms = milestones(row);
  const xs = layout(ms);
  const [p, setP] = useState(0);
  const [run, setRun] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      setP(1);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / DURATION);
      setP(1 - Math.pow(1 - k, 3));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    setP(0);
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [run]);

  const head = xs[0] + (xs[xs.length - 1] - xs[0]) * p;
  const stageAt = (i: number): Stage => {
    let s: Stage = "unseen";
    for (let j = 0; j <= i; j++) {
      if (ms[j].kind === "flagged" && s === "unseen") s = "flagged";
      if (ms[j].kind === "met") s = "met";
    }
    return s;
  };
  // Where we stopped engaging: after we met them, or after we flagged them and nobody acted.
  const lastOurs = ms.reduce(
    (acc, m, i) => (m.kind === "flagged" || m.kind === "met" ? i : acc),
    -1,
  );
  const finalStage = stageAt(ms.length - 1);
  const passedX = lastOurs >= 0 ? xs[lastOurs] : null;
  const roundX = xs[xs.length - 1];
  const done = p >= 0.999;

  const lead = row.weFlaggedDaysBefore;
  const callout =
    row.miss === "never-saw"
      ? `Not in FirstSignal · ${row.firm.name} got there ${weeks(row.firmEngagedDaysBefore ?? 0)} before the round`
      : row.miss === "saw-no-action"
        ? `Flagged ${weeks(lead ?? 0)} before the round · nobody reached out`
        : `Met ${weeks(Math.round((new Date(row.deal.at).getTime() - new Date(row.metOn!).getTime()) / DAY))} before the round · ${row.firm.name} won it`;

  return (
    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gradient-to-b from-gray-50 to-white px-4 pt-2 pb-3 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setRun((n) => n + 1);
        }}
        aria-label="Replay"
        title="Replay"
        className="absolute top-2 right-2 z-10 cursor-pointer rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>

      <div className="relative h-[212px]">
        {/* the line, revealed left to right */}
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 212"
          aria-hidden
        >
          {ms.slice(0, -1).map((m, i) => {
            const x1 = xs[i];
            const x2 = Math.min(xs[i + 1], head);
            if (x2 <= x1) return null;
            const seg =
              lastOurs < 0 || i >= lastOurs
                ? { color: LOST[finalStage], dashed: true }
                : SEGMENT[stageAt(i)];
            return (
              <line
                key={m.kind + i}
                x1={x1}
                x2={x2}
                y1={88}
                y2={88}
                stroke={seg.color}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={seg.dashed ? "10 8" : undefined}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {/* gaps between stops */}
        {ms.slice(0, -1).map((m, i) => {
          const mid = (xs[i] + xs[i + 1]) / 2;
          const days = Math.round((ms[i + 1].at - m.at) / DAY);
          return (
            <span
              key={`gap-${i}`}
              style={{ left: `${mid}%`, opacity: head >= mid ? 1 : 0 }}
              className="absolute top-[64px] -translate-x-1/2 text-[10px] text-gray-400 tabular-nums transition-opacity dark:text-neutral-500"
            >
              +{days}d
            </span>
          );
        })}

        {/* stops */}
        {ms.map((m, i) => {
          const shown = head >= xs[i] - 0.01;
          const big = i === 0 || m.kind === "round";
          return (
            <div
              key={m.kind + i}
              style={{
                left: `${xs[i]}%`,
                opacity: shown ? 1 : 0,
                transform: `translateX(-50%) scale(${shown ? 1 : 0.6})`,
              }}
              className="absolute top-0 flex h-full flex-col items-center transition-[opacity,transform] duration-300"
            >
              {m.up ? (
                <div className="flex h-[88px] flex-col items-center justify-end">
                  <Label m={m} />
                  <span className="mt-1 h-5 w-px bg-gray-300 dark:bg-neutral-600" />
                </div>
              ) : (
                <div className="h-[88px]" />
              )}
              <span
                className={`absolute top-[88px] -translate-y-1/2 rounded-full border-[3px] bg-white dark:bg-neutral-950 ${DOT[m.kind]} ${big ? "h-6 w-6" : "h-4 w-4"} ${m.kind === "round" && done ? "shadow-[0_0_0_6px_rgba(139,92,246,0.18)]" : ""}`}
              />
              {!m.up && (
                <div className="mt-4 flex flex-col items-center">
                  <span className="mb-1 h-5 w-px bg-gray-300 dark:bg-neutral-600" />
                  <Label m={m} />
                </div>
              )}
            </div>
          );
        })}

        {/* the round pill */}
        {row.deal.amountUsdM !== undefined && (
          <span
            style={{ left: `${roundX}%`, opacity: done ? 1 : 0 }}
            className="absolute top-[34px] -translate-x-1/2 rounded-md bg-violet-500 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-white shadow-sm transition-opacity duration-500"
          >
            {newsMoney(row.deal.amountUsdM)} {row.deal.round}
          </span>
        )}

        {/* us, standing where we let it go */}
        {passedX !== null && (
          <img
            src={cartoon("January Capital")}
            alt=""
            title="Us"
            style={{ left: `${passedX}%`, opacity: head >= passedX ? 1 : 0 }}
            className="pointer-events-none absolute top-[63px] h-6 w-6 -translate-x-[120%] rounded-full bg-white ring-1 ring-gray-200 transition-opacity dark:bg-neutral-800 dark:ring-neutral-700"
          />
        )}
        {/* the founder, walking to the round */}
        <img
          src={cartoon(row.founder?.name ?? row.deal.company ?? row.deal.id)}
          alt=""
          title={row.founder?.name ?? "Founder"}
          style={{ left: `${head}%`, transform: `translateX(${done ? "-140%" : "-50%"})` }}
          className="pointer-events-none absolute top-[62px] h-7 w-7 transition-transform duration-500 rounded-full bg-white shadow ring-1 ring-gray-200 dark:bg-neutral-800 dark:ring-neutral-700"
        />

        {/* what it means */}
        <span
          style={{
            left: `${((passedX ?? xs[0]) + roundX) / 2}%`,
            opacity: done ? 1 : 0,
          }}
          className="absolute top-[180px] max-w-[70%] -translate-x-1/2 truncate rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium whitespace-nowrap text-gray-800 shadow-sm transition-opacity duration-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
        >
          {callout}
        </span>
      </div>
    </div>
  );
}

function Label({ m }: { m: Milestone }) {
  return (
    <div className="text-center whitespace-nowrap">
      <p className={`text-[10px] font-medium ${DATE_TONE[m.kind]}`}>
        {shortDate(m.at)}
      </p>
      <p className="text-xs font-medium text-gray-800 dark:text-neutral-100">
        {m.title}
      </p>
    </div>
  );
}
