import type { LucideIcon } from "lucide-react";
import { AGENT_NAME } from "../associate/brand";
import {
  LayoutDashboard,
  Inbox,
  Radar,
  Landmark,
  CreditCard,
  Layers,
  UserSearch,
  Waypoints,
  Users,
  Building2,
  TrendingUp,
  Telescope,
  Eye,
  FileText,
  HelpCircle,
  Crosshair,
  CircleUserRound,
  Sparkles,
  Binoculars,
  ScanEye,
} from "lucide-react";

export type NavView = "equity-signals" | "inbox" | "inbox-v2" | "associate" | "investor-tracking" | "tracking" | "reports" | "profile";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  badge?: string;
  collapsible?: boolean;
  /** Only nav items tied to an actual view are clickable; the rest are inert placeholders. */
  view?: NavView;
}

export const navItems: NavItem[] = [
  { label: "My View", icon: CircleUserRound, badge: "5", view: "inbox-v2" },
  { label: AGENT_NAME, icon: Sparkles, view: "associate" },
  { label: "Investor Tracking", icon: Binoculars, view: "investor-tracking" },
  { label: "Tracking", icon: ScanEye, view: "tracking" },
  { label: "Inbox", icon: Inbox, view: "inbox" },
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Equity Signals", icon: Radar, view: "equity-signals" },
  { label: "LP Signals", icon: Landmark, badge: "92" },
  { label: "Credit Signals", icon: CreditCard, badge: "15" },
  { label: "TFF", icon: Layers, collapsible: true },
  { label: "Researcher", icon: UserSearch, badge: "84" },
  { label: "Signal Source", icon: Waypoints },
  { label: "People", icon: Users },
  { label: "Companies", icon: Building2 },
  { label: "Traction", icon: TrendingUp },
  { label: "Scout", icon: Telescope, badge: "99+" },
  { label: "Watcher", icon: Eye },
  { label: "Reports", icon: FileText, view: "reports" },
  { label: "FAQ", icon: HelpCircle },
  { label: "Crosshair", icon: Crosshair },
];
