import mcs from "node-mcstatus";
import type { RowDataPacket } from "mysql2";
import { db } from "../config/db.js";

interface ServerStatsRow extends RowDataPacket {
  online_players: number;
  max_players: number;
}

export async function updateServerStats() {
  try {
    const result = await mcs.statusJava("krazymc.playit.plus", 25565);

    const online = result.players?.online ?? 0;
    const max = result.players?.max ?? 0;

    await db.query(
      `UPDATE server_stats
             SET online_players = ?,
             max_players = ?,
             recorded_at = CURRENT_TIMESTAMP
             WHERE id = 1`,
      [online, max],
    );

    console.log(`Server stats updated: ${online}/${max}`);
    console.log("Players:", result.players);
    console.log("Version:", result.version);
    console.log("MOTD:", result.motd);
  } catch (error) {
    console.error("Failed to update server stats:", error);
  }
}

export async function getServerStats(req: any, res: any) {
  try {
    const [rows] = await db.query<ServerStatsRow[]>(
      `SELECT online_players, max_players
             FROM server_stats
             WHERE id = 1`,
    );

    const row = rows[0];

    if (!row) {
      return res.status(404).json({
        error: "Server stats not found",
      });
    }

    res.json({
      online_players: row.online_players,
      max_players: row.max_players,
    });
  } catch (error) {
    console.error("Failed to get server stats:", error);

    res.status(500).json({
      error: "Database error",
    });
  }
}
