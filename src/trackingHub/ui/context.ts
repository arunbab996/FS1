import { createContext, useContext } from "react";
import type { EventTarget } from "../types";

/** What the person drawer should show: a tracked person, a FirstSignal person, or an untracked target. */
export type DrawerRequest =
  | { personId: string; section?: "timeline" | "diff" | "network" | "watch"; eventId?: string }
  | { fsPersonId: string }
  | { target: EventTarget };

export interface HubUI {
  openDrawer: (req: DrawerRequest) => void;
  toast: (text: string) => void;
}

export const HubUIContext = createContext<HubUI>({ openDrawer: () => {}, toast: () => {} });
export const useHubUI = () => useContext(HubUIContext);
