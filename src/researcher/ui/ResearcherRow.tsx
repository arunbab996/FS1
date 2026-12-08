import { EyeOff, MoreHorizontal, NotebookPen, Send } from "lucide-react";
import { useRef, useState } from "react";
import { flagOf } from "../format";
import { shortAffiliation, whyNow, type Heat } from "../heat";
import type { Researcher, Stage } from "../types";
import { FieldChip, HeatBadge, OwnerBadge, RAvatar, SocialLinks, StageChip, TeamFormingChip } from "./bits";
import { menuItem, menuPanel, useDismiss } from "../popover";

export interface RowProps {
  r: Researcher;
  heat: Heat;
  owner: string | null;
  stage: Stage;
  team: Researcher[];
  isMine: boolean;
  now: number;
  onOpen: () => void;
  onClaim: () => void;
  onSendToSignals: () => void;
  onAddNote: () => void;
  onHide: () => void;
}

/** One researcher, two dense lines: who they are, then why now. */
export function ResearcherRow({ r, heat, owner, stage, team, isMine, now, onOpen, onClaim, onSendToSignals, onAddNote, onHide }: RowProps) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, menu, () => setMenu(false));

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      data-researcher={r.id}
      className="group flex cursor-pointer items-center gap-3 border-b border-gray-100 px-4 py-2.5 outline-none last:border-b-0 hover:bg-gray-50/80 focus-visible:bg-gray-50 dark:border-neutral-800 dark:hover:bg-neutral-900/70 dark:focus-visible:bg-neutral-900"
    >
      <RAvatar r={r} size={36} />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="max-w-[45%] shrink-0 truncate text-sm font-semibold text-gray-950 dark:text-neutral-50">{r.name}</span>
          <span className="min-w-[2.5rem] shrink truncate text-sm text-gray-500 dark:text-neutral-400">{shortAffiliation(r.affiliation.name)}</span>
          <span className="shrink-0 text-sm" title={r.country} aria-label={r.country}>
            {flagOf(r.country)}
          </span>
          {team.length > 0 && <TeamFormingChip withNames={team.map((t) => t.name)} />}
          <span className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden [mask-image:linear-gradient(to_right,black_85%,transparent)]">
            {r.fields.slice(0, 2).map((f) => (
              <FieldChip key={f} field={f} />
            ))}
          </span>
        </div>
        <p title={whyNow(r, now)} className="mt-0.5 truncate text-[13px] text-gray-600 dark:text-neutral-300">{whyNow(r, now)}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        <HeatBadge heat={heat} />
        <span className="flex w-[64px] justify-center">
          <OwnerBadge owner={owner} />
        </span>
        <span className="hidden w-[88px] lg:flex">
          <StageChip stage={stage} />
        </span>
        <SocialLinks r={r} />
        {owner ? (
          <span className="w-[60px]" />
        ) : (
          <button
            type="button"
            onClick={onClaim}
            className="w-[60px] cursor-pointer rounded-lg bg-gray-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white"
          >
            Claim
          </button>
        )}
        <div ref={ref} className="relative">
          <button
            type="button"
            aria-label={`More actions for ${r.name}`}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menu && (
            <div role="menu" className={`${menuPanel} right-0`}>
              <button type="button" role="menuitem" className={menuItem} onClick={() => (setMenu(false), onSendToSignals())}>
                <Send className="h-3.5 w-3.5" /> Send to Signals
              </button>
              <button type="button" role="menuitem" className={menuItem} onClick={() => (setMenu(false), onAddNote())}>
                <NotebookPen className="h-3.5 w-3.5" /> Add note
              </button>
              <button type="button" role="menuitem" className={menuItem} onClick={() => (setMenu(false), onHide())}>
                <EyeOff className="h-3.5 w-3.5" /> Hide
              </button>
            </div>
          )}
        </div>
      </div>
      {isMine && <span className="sr-only">Claimed by you</span>}
    </div>
  );
}
