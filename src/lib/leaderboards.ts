import type { LucideIcon } from "lucide-react";
import { Footprints, PawPrint, Hammer, HeartPulse, Fish, Pickaxe, Swords, Clock, Users } from "lucide-react";

export type LeaderboardPeriod = "all" | "daily" | "weekly" | "monthly";
export type DistanceUnit = "blocks" | "km";

export interface LeaderboardDef {
  id: string;
  label: string;
  category: string;
  icon: LucideIcon;
  supportsPeriod: boolean;
  supportsUnit?: boolean;
  format: (value: number, unit?: DistanceUnit) => string;
}

function formatCount(n: number): string {
  return Math.round(n).toLocaleString();
}

// CONFIRMED via the actual AJLeaderboards javascript expansion source:
//   total = sum of *_one_cm stats (centimeters)
//   stored value = (total / 100000).toFixed(2)   <-- this IS kilometers
// So the raw `value` column is already KM, not blocks and not cm.
// To show blocks, multiply back up by 1000.
function formatDistanceValue(
  rawKm: number,
  unit: DistanceUnit = "km"
): string {
  if (unit === "blocks") {
    return Math.floor(rawKm * 1000).toLocaleString();
  }

  return `${rawKm.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })} km`;
}

// Confirmed separately: AJLeaderboards' time_played raw `value` is in
// SECONDS, not ticks (see prior fix — 2d20h46m real vs 3h26m shown before
// this correction, exactly matching a 20x error from treating seconds as
// ticks).
export function formatPlaytimeSeconds(seconds: number): string {
  const totalMinutes = Math.floor(seconds / 60);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export const LEADERBOARDS: LeaderboardDef[] = [
  {
    id: "totaldistance",
    label: "Total Distance",
    category: "Movement",
    icon: Footprints,
    supportsPeriod: true,
    supportsUnit: true,
    format: (value, unit = "km") => formatDistanceValue(value, unit),
  },
  {
    id: "animals_bred",
    label: "Animals Bred",
    category: "Husbandry",
    icon: PawPrint,
    supportsPeriod: true,
    format: formatCount,
  },
  {
    id: "craft_item",
    label: "Items Crafted",
    category: "Crafting",
    icon: Hammer,
    supportsPeriod: true,
    format: formatCount,
  },
  {
    id: "days_since_death",
    label: "Days Since Death",
    category: "Survival",
    icon: HeartPulse,
    supportsPeriod: false,
    format: (v) => `${formatCount(v)} day${Math.round(v) === 1 ? "" : "s"}`,
  },
  {
    id: "fish_caught",
    label: "Fish Caught",
    category: "Fishing",
    icon: Fish,
    supportsPeriod: true,
    format: formatCount,
  },
  {
    id: "mine_block",
    label: "Blocks Mined",
    category: "Mining",
    icon: Pickaxe,
    supportsPeriod: true,
    format: formatCount,
  },
  {
    id: "mob_kills",
    label: "Mob Kills",
    category: "Combat",
    icon: Swords,
    supportsPeriod: true,
    format: formatCount,
  },
  {
    id: "time_played",
    label: "Time Played",
    category: "Time Played",
    icon: Clock,
    supportsPeriod: true,
    format: (value) => formatPlaytimeSeconds(value),
  },
  {
    id: "traded_with_villager",
    label: "Villager Trades",
    category: "Trades",
    icon: Users,
    supportsPeriod: true,
    format: formatCount,
  },
];

export const LEADERBOARD_MAP = new Map(LEADERBOARDS.map((l) => [l.id, l]));

export const PERIODS: { id: LeaderboardPeriod; label: string }[] = [
  { id: "all", label: "All-time" },
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

// Rolling window length per period, matching how AJLeaderboards actually
// resets: 24h after *this player's* last reset, not a synced clock time.
// const PERIOD_DURATION_MS: Record<Exclude<LeaderboardPeriod, "all">, number> = {
//   daily: 24 * 60 * 60 * 1000,
//   weekly: 7 * 24 * 60 * 60 * 1000,
//   monthly: 30 * 24 * 60 * 60 * 1000,
// };

export function toDate(timestamp: number | null): Date | null {
  if (timestamp == null) return null;
  const ms = timestamp > 10_000_000_000 ? timestamp : timestamp * 1000;
  return new Date(ms);
}

const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

// Normalizes the raw reset timestamp down to midnight of that same date,
// so periods always display as clean calendar days/weeks/months (12:00 AM
// to 11:59 PM) rather than the literal reset clock-time (e.g. 4:06 AM),
// which is just an artifact of when AJLeaderboards happened to first track
// this player — not something meaningful to show.
function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

function startOfWeek(d: Date): Date {
  const out = startOfDay(d);
  out.setDate(out.getDate() - out.getDay()); // back up to Sunday
  return out;
}

function startOfMonth(d: Date): Date {
  const out = startOfDay(d);
  out.setDate(1);
  return out;
}

export function formatPeriodLabel(period: LeaderboardPeriod, timestamp: number | null): string | null {
  if (period === "all") return null;
  const raw = toDate(timestamp);
  if (!raw) return null;

  if (period === "daily") {
    const day = startOfDay(raw);
    return `Today — ${fmtDate(day)}, 12:00 AM to 11:59 PM`;
  }
  if (period === "weekly") {
    const start = startOfWeek(raw);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return `This week — ${fmtDate(start)} to ${fmtDate(end)}`;
  }
  const start = startOfMonth(raw);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  return `This month — ${fmtDate(start)} to ${fmtDate(end)}`;
}