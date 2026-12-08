import { Check, ChevronDown, Flame, Users } from "lucide-react";
import { useRef, useState } from "react";
import { menuItem, menuPanel, useDismiss } from "../popover";
import { HoverPopup } from "../../components/HoverPopup";
import { LinkedinIcon } from "../../components/icons/LinkedinIcon";
import { TwitterIcon } from "../../components/icons/TwitterIcon";
import { initials, sourcerColor } from "../../utils/analystAvatar";
import { FULL_WEIGHT_DAYS, ZERO_AT_DAYS, type Heat } from "../heat";
import { BAND_TONE, STAGE_TONE, ago } from "../format";
import { STAGES, type Researcher, type Stage } from "../types";

/** Their photo when we have one, otherwise initials. */
export function RAvatar({ r, size = 36 }: { r: Pick<Researcher, "name" | "avatar_url">; size?: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.34) };
  if (!r.avatar_url || failed)
    return (
      <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 font-semibold text-slate-600 dark:from-neutral-700 dark:to-neutral-800 dark:text-neutral-200">
        {initials(r.name).slice(0, 2)}
      </span>
    );
  return <img src={r.avatar_url} alt="" style={style} onError={() => setFailed(true)} className="shrink-0 rounded-full object-cover" />;
}

/** Heat score badge. Hovering shows exactly how the number was made. */
export function HeatBadge({ heat, size = "md" }: { heat: Heat; size?: "md" | "lg" }) {
  return (
    <HoverPopup
      variant="card"
      width={300}
      trigger={
        <span
          aria-label={`Heat ${heat.score}, ${heat.band}`}
          className={`inline-flex cursor-help items-center gap-1 rounded-lg font-semibold tabular-nums ${BAND_TONE[heat.band]} ${size === "lg" ? "px-2.5 py-1 text-sm" : "min-w-[46px] justify-center px-1.5 py-0.5 text-xs"}`}
        >
          {heat.band !== "Cool" && <Flame className={size === "lg" ? "h-4 w-4" : "h-3 w-3"} />}
          {heat.score}
        </span>
      }
      content={<HeatBreakdown heat={heat} />}
    />
  );
}

export function HeatBreakdown({ heat }: { heat: Heat }) {
  return (
    <div className="text-xs text-gray-700 dark:text-neutral-200">
      <p className="flex items-center justify-between font-medium text-gray-950 dark:text-neutral-50">
        <span>
          Heat {heat.score} · {heat.band}
        </span>
        <span className="font-normal text-gray-400">Hot ≥ 60 · Warm ≥ 30</span>
      </p>
      {heat.parts.length === 0 ? (
        <p className="mt-2 text-gray-500 dark:text-neutral-400">No scored signals in the last {ZERO_AT_DAYS} days.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {heat.parts.map((p, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate">
                {p.label} <span className="text-gray-400">· {ago(p.date)}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                {p.factor < 1 && <span className="text-gray-400">{p.base} × {p.factor.toFixed(2)} = </span>}+{Number.isInteger(p.points) ? p.points : p.points.toFixed(1)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {heat.raw > 100 && <p className="mt-1.5 text-gray-400">Adds up to {Math.round(heat.raw)}, capped at 100.</p>}
      <p className="mt-2 border-t border-gray-100 pt-2 text-[11px] leading-snug text-gray-400 dark:border-neutral-700">
        Signals count in full for {FULL_WEIGHT_DAYS} days, then fade to zero by day {ZERO_AT_DAYS}.
      </p>
    </div>
  );
}

export function TeamFormingChip({ withNames }: { withNames: string[] }) {
  return (
    <span title={`Also heating up: ${withNames.join(", ")}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-2 py-0.5 text-[11px] font-semibold text-white">
      <Users className="h-3 w-3" /> Team forming
    </span>
  );
}

export function FieldChip({ field }: { field: string }) {
  return <span className="inline-block max-w-[160px] shrink-0 truncate rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">{field}</span>;
}

export function StageChip({ stage }: { stage: Stage }) {
  return <span className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${STAGE_TONE[stage]}`}>{stage}</span>;
}

export function OwnerBadge({ owner }: { owner: string | null }) {
  if (!owner) return <span className="text-[11px] text-gray-400 dark:text-neutral-500">Unclaimed</span>;
  return (
    <span title={`Owner: ${owner}`} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${sourcerColor(owner)}`}>
      {initials(owner).slice(0, 2)}
    </span>
  );
}

export function SocialLinks({ r, size = "sm" }: { r: Researcher; size?: "sm" | "md" }) {
  const cls = `inline-flex items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 ${size === "sm" ? "h-7 w-7" : "h-8 w-8"}`;
  return (
    <span className="flex items-center">
      {r.linkedin_url ? (
        <a href={r.linkedin_url} target="_blank" rel="noreferrer" aria-label={`${r.name} on LinkedIn`} className={cls} onClick={(e) => e.stopPropagation()}>
          <LinkedinIcon className="h-3.5 w-3.5" />
        </a>
      ) : (
        <span className={`${cls} pointer-events-none opacity-30`} aria-hidden>
          <LinkedinIcon className="h-3.5 w-3.5" />
        </span>
      )}
      {r.x_url ? (
        <a href={r.x_url} target="_blank" rel="noreferrer" aria-label={`${r.name} on X`} className={cls} onClick={(e) => e.stopPropagation()}>
          <TwitterIcon className="h-3.5 w-3.5" />
        </a>
      ) : (
        <span className={`${cls} pointer-events-none opacity-30`} aria-hidden>
          <TwitterIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </span>
  );
}

/** Stage picker used in the row menu and the profile header. */
export function StageSelect({ value, onChange }: { value: Stage; onChange: (s: Stage) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex cursor-pointer items-center gap-1 rounded-full">
        <StageChip stage={value} />
        <ChevronDown className="h-3 w-3 text-gray-400" />
      </button>
      {open && (
        <div role="listbox" className={`${menuPanel} right-0`}>
          {STAGES.map((s) => (
            <button
              key={s}
              type="button"
              role="option"
              aria-selected={s === value}
              onClick={() => {
                onChange(s);
                setOpen(false);
              }}
              className={menuItem}
            >
              <Check className={`h-3.5 w-3.5 ${s === value ? "text-gray-900 dark:text-neutral-100" : "invisible"}`} />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-neutral-800">
      <span className="h-9 w-9 rounded-full bg-gray-100 dark:bg-neutral-800" />
      <span className="flex-1 space-y-2">
        <span className="block h-3 w-1/3 rounded bg-gray-100 dark:bg-neutral-800" />
        <span className="block h-3 w-2/3 rounded bg-gray-100 dark:bg-neutral-800" />
      </span>
      <span className="h-5 w-12 rounded-lg bg-gray-100 dark:bg-neutral-800" />
      <span className="h-7 w-16 rounded-lg bg-gray-100 dark:bg-neutral-800" />
    </div>
  );
}
