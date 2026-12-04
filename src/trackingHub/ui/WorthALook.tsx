import { Inbox, Sparkles, TrendingUp, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, CompanyTile } from "../../tracking/ui/common";
import { timeAgo } from "../../tracking/time";
import { sendToInbox, trackAsTalent } from "../actions";
import type { Card } from "../selectors";
import { dismissCard, useHub } from "../store";
import { monthName, monthYear, shortMove } from "../copy";
import { useHubUI } from "./context";
import { OverflowMenu, SentChip } from "./shared";
import { ghostButton, primaryButton } from "./styles";

const ACCENT = {
  second_look: { shell: "border-amber-200 bg-gradient-to-b from-amber-50 to-white dark:border-amber-500/30 dark:from-amber-500/10 dark:to-neutral-900", label: "text-amber-700 dark:text-amber-300", name: "Second look", icon: Undo2 },
  converging: { shell: "border-violet-200 bg-gradient-to-b from-violet-50 to-white dark:border-violet-500/30 dark:from-violet-500/10 dark:to-neutral-900", label: "text-violet-700 dark:text-violet-300", name: "Converging", icon: Sparkles },
  big_move: { shell: "border-sky-200 bg-gradient-to-b from-sky-50 to-white dark:border-sky-500/30 dark:from-sky-500/10 dark:to-neutral-900", label: "text-sky-700 dark:text-sky-300", name: "Big move", icon: TrendingUp },
};

/** The top of Activity: up to eight cards worth stopping for, in a horizontal strip. */
export function WorthALook({ cards }: { cards: Card[] }) {
  const hub = useHub();
  const { openDrawer, toast } = useHubUI();
  if (cards.length === 0) return null;

  return (
    <section className="mt-5">
      <h2 className="text-sm font-medium text-gray-950 dark:text-neutral-50">
        Worth a look <span className="font-normal text-gray-400 dark:text-neutral-500">· {cards.length}</span>
      </h2>
      <div className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
        {cards.map((card) => {
          const accent = ACCENT[card.kind];
          const Icon = accent.icon;
          const subject = card.kind === "converging" ? card.converging.target : null;
          const person = card.person;
          const name = person?.name ?? subject!.name;
          const sentId = person?.id ?? subject?.key ?? "";
          const sent = hub.sent.includes(sentId);
          const open = () =>
            card.kind === "converging"
              ? openDrawer(person ? { personId: person.id } : { target: card.converging.target })
              : openDrawer({ personId: card.person.id, section: "diff", eventId: card.event.id });

          let why = "";
          let trigger: ReactNode = null;
          if (card.kind === "second_look") {
            why = `Passed in ${monthName(card.person.passed!.on)}. ${shortMove(card.event)}`;
            trigger = (
              <p className="text-xs text-amber-800/80 dark:text-amber-200/80">
                You passed in {monthYear(card.person.passed!.on)} · {card.person.passed!.by}
              </p>
            );
          } else if (card.kind === "big_move") {
            why = shortMove(card.event);
            trigger = <p className="text-xs text-gray-500 dark:text-neutral-400">{card.person.headline} · {timeAgo(card.event.occurredAt)} ago</p>;
          } else if (card.kind === "converging") {
            const c = card.converging;
            why = `${c.actors.length} people you track ${c.channels.length > 1 ? "followed or engaged with" : c.channels[0] === "X" ? "followed" : "engaged with"} them this week.`;
            trigger = (
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {c.actors.slice(0, 4).map((a) => (
                    <span key={a.id} title={a.name} className="rounded-full ring-2 ring-white dark:ring-neutral-900">
                      <Avatar name={a.name} size={22} />
                    </span>
                  ))}
                </div>
                <span className="text-xs text-gray-500 dark:text-neutral-400">{c.channels.join(" + ")}</span>
              </div>
            );
          }

          return (
            <div key={card.key} className={`flex w-[290px] shrink-0 snap-start flex-col rounded-2xl border p-4 ${accent.shell}`}>
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide uppercase ${accent.label}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {accent.name}
                </span>
                <OverflowMenu
                  items={[
                    { label: "Dismiss", onClick: () => dismissCard(card.key) },
                    ...(!(person?.roles.includes("talent") ?? false)
                      ? [{ label: "Track as Talent", onClick: () => toast(trackAsTalent(person ?? subject!)) }]
                      : []),
                  ]}
                />
              </div>
              <button type="button" onClick={open} className="mt-2 flex cursor-pointer items-center gap-3 text-left">
                {subject?.kind === "company" ? <CompanyTile name={name} size={40} /> : <Avatar name={name} size={40} />}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-gray-950 dark:text-neutral-50">{name}</span>
                  <span className="block truncate text-xs text-gray-500 dark:text-neutral-400">{person?.headline ?? subject?.headline}</span>
                </span>
              </button>
              <p className="mt-3 text-sm leading-snug text-gray-800 dark:text-neutral-200">{why}</p>
              <div className="mt-2">{trigger}</div>
              <div className="mt-auto flex items-center gap-1.5 pt-4">
                {sent ? (
                  <SentChip />
                ) : (
                  <button
                    type="button"
                    onClick={() => toast(sendToInbox({ id: sentId, name, fsPersonId: person?.fsPersonId ?? subject?.fsPersonId }))}
                    className={primaryButton}
                  >
                    <Inbox className="h-3.5 w-3.5" /> Send to Inbox
                  </button>
                )}
                <button type="button" onClick={open} className={ghostButton}>
                  Profile
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
