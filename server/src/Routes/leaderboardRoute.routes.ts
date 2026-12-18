import express from "express";
import { db } from "../config/db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

type Period = "all" | "daily" | "weekly" | "monthly";
const VALID_PERIODS: Period[] = ["all", "daily", "weekly", "monthly"];

interface LeaderboardDef {
  id: string;
  table: string;
  label: string;
  category: string;
  /** "days_since_death" is a running streak, not a period gain — no daily/weekly/monthly view for it. */
  supportsPeriod: boolean;
}

// Whitelist — table/column names are interpolated into SQL below (mysql2
// can't parameterize identifiers), so req.params.id is NEVER used directly;
// it's only ever used to look up an entry here.
const LEADERBOARDS: LeaderboardDef[] = [
  {
    id: "totaldistance",
    table: "ajlb_javascript_totaldistance",
    label: "Total Distance",
    category: "Movement",
    supportsPeriod: true,
  },
  {
    id: "animals_bred",
    table: "ajlb_statistic_animals_bred",
    label: "Animals Bred",
    category: "Husbandry",
    supportsPeriod: true,
  },
  {
    id: "craft_item",
    table: "ajlb_statistic_craft_item",
    label: "Items Crafted",
    category: "Crafting",
    supportsPeriod: true,
  },
  {
    id: "days_since_death",
    table: "ajlb_statistic_days_since_death",
    label: "Days Since Death",
    category: "Survival",
    supportsPeriod: false,
  },
  {
    id: "fish_caught",
    table: "ajlb_statistic_fish_caught",
    label: "Fish Caught",
    category: "Fishing",
    supportsPeriod: true,
  },
  {
    id: "mine_block",
    table: "ajlb_statistic_mine_block",
    label: "Blocks Mined",
    category: "Mining",
    supportsPeriod: true,
  },
  {
    id: "mob_kills",
    table: "ajlb_statistic_mob_kills",
    label: "Mob Kills",
    category: "Combat",
    supportsPeriod: true,
  },
  {
    id: "time_played",
    table: "ajlb_statistic_time_played",
    label: "Time Played",
    category: "General",
    supportsPeriod: true,
  },
  {
    id: "traded_with_villager",
    table: "ajlb_statistic_traded_with_villager",
    label: "Villager Trades",
    category: "Social",
    supportsPeriod: true,
  },
];

const LEADERBOARD_MAP = new Map(LEADERBOARDS.map((l) => [l.id, l]));

const PERIOD_COLUMNS: Record<
  Exclude<Period, "all">,
  { delta: string; timestamp: string }
> = {
  daily: { delta: "daily_delta", timestamp: "daily_timestamp" },
  weekly: { delta: "weekly_delta", timestamp: "weekly_timestamp" },
  monthly: { delta: "monthly_delta", timestamp: "monthly_timestamp" },
};

// GET /api/leaderboards/:id?period=all|daily|weekly|monthly
router.get("/:id", auth, async (req, res) => {
  const idParam = req.params.id;
  const boardId = Array.isArray(idParam) ? idParam[0] : idParam;
  const def = boardId ? LEADERBOARD_MAP.get(boardId) : undefined;
  if (!def) {
    return res.status(404).json({ message: "Unknown leaderboard" });
  }

  const periodParam = req.query.period;
  const requestedPeriod =
    (Array.isArray(periodParam) ? periodParam[0] : periodParam) ?? "all";
  if (
    typeof requestedPeriod !== "string" ||
    !VALID_PERIODS.includes(requestedPeriod as Period)
  ) {
    return res.status(400).json({ message: "Invalid period" });
  }
  // days_since_death (and any future non-period board) always falls back to all-time.
  const period: Period = def.supportsPeriod
    ? (requestedPeriod as Period)
    : "all";

  const sortColumn = period === "all" ? "value" : PERIOD_COLUMNS[period].delta;
  const timestampColumn =
    period === "all" ? "last_updated" : PERIOD_COLUMNS[period].timestamp;

  try {
    const [topRows]: any = await db.query(
      `SELECT id, namecache, \`${sortColumn}\` AS value, \`${timestampColumn}\` AS period_timestamp
       FROM \`${def.table}\`
       WHERE \`${sortColumn}\` IS NOT NULL
       ORDER BY \`${sortColumn}\` DESC
       LIMIT 10`,
    );

    const top = topRows.map((row: any, i: number) => ({
      rank: i + 1,
      uuid: row.id,
      name: row.namecache,
      value: Number(row.value),
      periodTimestamp:
        row.period_timestamp != null ? Number(row.period_timestamp) : null,
    }));

    let me = null as null | {
      rank: number;
      uuid: string;
      name: string;
      value: number;
      periodTimestamp: number | null;
      inTop: boolean;
    };

    const myUuid = req.user!.uuid;
    const [myRows]: any = await db.query(
      `SELECT id, namecache, \`${sortColumn}\` AS value, \`${timestampColumn}\` AS period_timestamp
       FROM \`${def.table}\`
       WHERE id = ?`,
      [myUuid],
    );

    if (myRows.length > 0 && myRows[0].value != null) {
      const myValue = Number(myRows[0].value);
      const [rankRows]: any = await db.query(
        `SELECT COUNT(*) AS higherCount FROM \`${def.table}\` WHERE \`${sortColumn}\` > ?`,
        [myValue],
      );
      const rank = Number(rankRows[0].higherCount) + 1;
      me = {
        rank,
        uuid: myUuid,
        name: myRows[0].namecache,
        value: myValue,
        periodTimestamp:
          myRows[0].period_timestamp != null
            ? Number(myRows[0].period_timestamp)
            : null,
        inTop: rank <= 10,
      };
    }

    res.json({
      id: def.id,
      label: def.label,
      category: def.category,
      period,
      supportsPeriod: def.supportsPeriod,
      top,
      me,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database error" });
  }
});

export default router;
