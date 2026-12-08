import { ArrowUpRight, Award, FileText, GitBranch, LogOut, Rocket, Sparkles, UserPlus, Users, type LucideIcon } from "lucide-react";
import type { Band } from "./heat";
import type { SignalType, Stage } from "./types";

const DAY = 86_400_000;

const FLAGS: Record<string, string> = {
  Singapore: "🇸🇬",
  Australia: "🇦🇺",
  "New Zealand": "🇳🇿",
  Malaysia: "🇲🇾",
  Indonesia: "🇮🇩",
  Thailand: "🇹🇭",
  Philippines: "🇵🇭",
  Vietnam: "🇻🇳",
  China: "🇨🇳",
  India: "🇮🇳",
  "United States": "🇺🇸",
  "United Kingdom": "🇬🇧",
};
export const flagOf = (country: string) => FLAGS[country] ?? "🌏";

/** "3d", "2w", "4mo". */
export function ago(iso: string, now = Date.now()): string {
  const days = Math.floor((now - Date.parse(iso)) / DAY);
  if (days < 1) {
    const hours = Math.max(1, Math.floor((now - Date.parse(iso)) / 3_600_000));
    return `${hours}h`;
  }
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.floor(days / 7)}w`;
  return `${Math.floor(days / 30)}mo`;
}

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export const BAND_TONE: Record<Band, string> = {
  Hot: "bg-rose-500 text-white",
  Warm: "bg-amber-400 text-amber-950",
  Cool: "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400",
};

export const STAGE_TONE: Record<Stage, string> = {
  "Not contacted": "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300",
  "Reached out": "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Met: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  Nurturing: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Building: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Passed: "bg-gray-100 text-gray-400 line-through dark:bg-neutral-800 dark:text-neutral-500",
};

export const SIGNAL_LOOK: Record<SignalType, { icon: LucideIcon; tone: string; label: string }> = {
  investor_connection: { icon: UserPlus, tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300", label: "Investor connection" },
  title_change: { icon: Sparkles, tone: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300", label: "Headline change" },
  left_institution: { icon: LogOut, tone: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300", label: "Left institution" },
  joined_accelerator: { icon: Rocket, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300", label: "Joined accelerator" },
  coauthor_moved: { icon: Users, tone: "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-300", label: "Co-author moved" },
  new_paper: { icon: FileText, tone: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300", label: "New paper" },
  github_org: { icon: GitBranch, tone: "bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-200", label: "GitHub org" },
  grant: { icon: Award, tone: "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300", label: "Grant" },
};

export const ExternalIcon = ArrowUpRight;
