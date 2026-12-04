import { send_to_inbox } from "../associate/tools";
import { ME } from "./data";
import { addPeople, markSent } from "./store";
import type { EventTarget, Role, TrackedPerson, Watch } from "./types";

/**
 * Actions shared by every Tracking screen. Sending to the Inbox uses the real Inbox for people who
 * are in FirstSignal (they show up in My View); others are marked as sent here only, since the
 * Inbox can't show people outside FirstSignal yet.
 */
export function sendToInbox(p: { id: string; name: string; fsPersonId?: string }): string {
  markSent(p.id);
  if (p.fsPersonId) {
    send_to_inbox({ person_id: p.fsPersonId, source: "Tracking" });
    return `Sent ${p.name} to your Inbox. They'll show up in My View.`;
  }
  return `Marked ${p.name} as sent to your Inbox.`;
}

export const ROLE_WATCH: Record<Role, Watch> = {
  talent: { moves: true, engagement: false, follows: false },
  network: { moves: false, engagement: true, follows: true },
};

/** One-click Track: add a target as Talent, watching their moves. */
export function trackAsTalent(t: EventTarget | TrackedPerson): string {
  const person: TrackedPerson =
    "key" in t
      ? {
          id: t.key,
          name: t.name,
          headline: t.headline,
          location: t.headline.split(" · ").at(-1) ?? "",
          country: "",
          roles: ["talent"],
          watch: ROLE_WATCH.talent,
          source: { type: "manual", label: "Manual" },
          owner: ME,
          addedOn: new Date().toISOString(),
          inFirstSignal: t.inFirstSignal,
          fsPersonId: t.fsPersonId,
        }
      : { ...t, roles: [...new Set([...t.roles, "talent" as const])], watch: { ...t.watch, moves: true }, owner: t.owner || ME, addedOn: t.addedOn || new Date().toISOString(), source: t.roles.length ? t.source : { type: "manual", label: "Manual" } };
  addPeople([person]);
  return `Tracking ${person.name} as Talent. Watching their moves.`;
}
