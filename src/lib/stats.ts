import type { LucideIcon } from "lucide-react";
import { Clock, Footprints, Moon, Skull, Swords, HeartCrack, Pickaxe, Hammer, Package, Users, ArrowUp } from "lucide-react";
import { formatLabel } from "./advancements";
import { formatDistance, type DistanceUnit } from "./format";

// Re-export so existing imports of `formatDistance` / `DistanceUnit` from
// "../lib/stats" keep working — but now there is only ONE implementation,
// defined in lib/format.ts.
export { formatDistance, type DistanceUnit };

// --- Raw stats.json shape (as returned by the API, wrapping vanilla's own
// "stats" + "DataVersion" structure under profile.stats) ------------------

export type RawStatTable = Record<string, number>;

export interface RawStats {
  "minecraft:custom"?: RawStatTable;
  "minecraft:mined"?: RawStatTable;
  "minecraft:used"?: RawStatTable;
  "minecraft:broken"?: RawStatTable;
  "minecraft:crafted"?: RawStatTable;
  "minecraft:dropped"?: RawStatTable;
  "minecraft:picked_up"?: RawStatTable;
  "minecraft:killed"?: RawStatTable;
  "minecraft:killed_by"?: RawStatTable;
}

export interface RawStatsFile {
  stats: RawStats;
  DataVersion?: number;
}

export type StatCategory = "general" | "movement" | "combat" | "blocks";

export const STAT_CATEGORY_LABEL: Record<StatCategory, string> = {
  general: "General",
  movement: "Movement",
  combat: "Combat",
  blocks: "Blocks",
};

export const STAT_CATEGORY_COLOR: Record<StatCategory, string> = {
  general: "#8fd3ff",
  movement: "#8fffb0",
  combat: "#ff8f8f",
  blocks: "#ffd98f",
};

// Every raw "*_one_cm" custom stat that represents ground/air/water/vehicle
// movement. Summed together this gives an overall "distance traveled".
export const MOVEMENT_CM_KEYS = [
  "minecraft:walk_one_cm",
  "minecraft:sprint_one_cm",
  "minecraft:crouch_one_cm",
  "minecraft:swim_one_cm",
  "minecraft:fly_one_cm",
  "minecraft:aviate_one_cm",
  "minecraft:boat_one_cm",
  "minecraft:minecart_one_cm",
  "minecraft:climb_one_cm",
  "minecraft:walk_on_water_one_cm",
  "minecraft:walk_under_water_one_cm",
  "minecraft:fall_one_cm",
  "minecraft:dive_one_cm",
  "minecraft:horse_one_cm",
  "minecraft:pig_one_cm",
];

export function formatPlaytime(ticks?: number | null): string {
  if (!ticks) return "—";
  const totalMinutes = Math.floor(ticks / 20 / 60);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

// NOTE: formatDistance used to be defined here with a single `cm` argument
// and no unit support. It has been removed — the real implementation now
// lives in lib/format.ts and is re-exported above.

export function formatCount(n?: number | null): string {
  if (n == null) return "—";
  return n.toLocaleString();
}

export function totalDistanceCm(custom?: RawStatTable): number {
  if (!custom) return 0;
  return MOVEMENT_CM_KEYS.reduce((sum, k) => sum + (custom[k] ?? 0), 0);
}

export function sumTable(table?: RawStatTable): number {
  if (!table) return 0;
  return Object.values(table).reduce((a, b) => a + b, 0);
}

export interface BreakdownEntry {
  key: string;
  label: string;
  value: number;
}

export function topEntries(table?: RawStatTable, limit = 20): BreakdownEntry[] {
  if (!table) return [];
  return Object.entries(table)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, value]) => ({ key, label: formatLabel(key.replace(/^minecraft:/, "")), value }));
}

export function movementBreakdown(custom?: RawStatTable): BreakdownEntry[] {
  if (!custom) return [];
  return MOVEMENT_CM_KEYS.map((key) => ({
    key,
    label: formatLabel(key.replace(/^minecraft:/, "").replace(/_one_cm$/, "")),
    value: custom[key] ?? 0,
  }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value);
}

export interface StatCardDef {
  id: string;
  title: string;
  category: StatCategory;
  description: string;
  icon: LucideIcon;
  kind: "time" | "distance" | "count";
  getValue: (stats: RawStats) => number;
  breakdownSource?: keyof RawStats;
}

export const STAT_CARDS: StatCardDef[] = [
  {
    id: "play_time",
    title: "Play Time",
    category: "general",
    description: "Total time spent in the world.",
    icon: Clock,
    kind: "time",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:play_time"] ?? 0,
  },
  {
    id: "distance",
    title: "Distance Traveled",
    category: "general",
    description: "Combined distance covered on foot, in water, in the air, and by vehicle.",
    icon: Footprints,
    kind: "distance",
    getValue: (s) => totalDistanceCm(s["minecraft:custom"]),
  },
  {
    id: "jumps",
    title: "Jumps",
    category: "movement",
    description: "Number of times you've jumped.",
    icon: ArrowUp,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:jump"] ?? 0,
  },
  {
    id: "sleep",
    title: "Nights Slept",
    category: "general",
    description: "Times you've slept in a bed.",
    icon: Moon,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:sleep_in_bed"] ?? 0,
  },
  {
    id: "deaths",
    title: "Deaths",
    category: "combat",
    description: "How many times you've died, broken down by cause.",
    icon: Skull,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:deaths"] ?? 0,
    breakdownSource: "minecraft:killed_by",
  },
  {
    id: "mob_kills",
    title: "Mob Kills",
    category: "combat",
    description: "Mobs defeated, broken down by type.",
    icon: Swords,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:mob_kills"] ?? 0,
    breakdownSource: "minecraft:killed",
  },
  {
    id: "player_kills",
    title: "Player Kills",
    category: "combat",
    description: "Other players you've defeated.",
    icon: Swords,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:player_kills"] ?? 0,
  },
  {
    id: "damage_dealt",
    title: "Damage Dealt",
    category: "combat",
    description: "Total damage points dealt to mobs and players.",
    icon: HeartCrack,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:damage_dealt"] ?? 0,
  },
  {
    id: "damage_taken",
    title: "Damage Taken",
    category: "combat",
    description: "Total damage points taken.",
    icon: HeartCrack,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:damage_taken"] ?? 0,
  },
  {
    id: "blocks_mined",
    title: "Blocks Mined",
    category: "blocks",
    description: "Blocks broken, broken down by type.",
    icon: Pickaxe,
    kind: "count",
    getValue: (s) => sumTable(s["minecraft:mined"]),
    breakdownSource: "minecraft:mined",
  },
  {
    id: "items_crafted",
    title: "Items Crafted",
    category: "blocks",
    description: "Items crafted, broken down by type.",
    icon: Hammer,
    kind: "count",
    getValue: (s) => sumTable(s["minecraft:crafted"]),
    breakdownSource: "minecraft:crafted",
  },
  {
    id: "items_picked_up",
    title: "Items Picked Up",
    category: "blocks",
    description: "Items picked up, broken down by type.",
    icon: Package,
    kind: "count",
    getValue: (s) => sumTable(s["minecraft:picked_up"]),
    breakdownSource: "minecraft:picked_up",
  },
  {
    id: "trades",
    title: "Villager Trades",
    category: "general",
    description: "Times you've traded with villagers.",
    icon: Users,
    kind: "count",
    getValue: (s) => s["minecraft:custom"]?.["minecraft:traded_with_villager"] ?? 0,
  },
];