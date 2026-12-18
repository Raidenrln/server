import express from "express";
import { db } from "../config/db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.get("/me", auth, async (req, res) => {
  try {
    const [rows]: any = await db.query(
      `
      SELECT
        p.uuid,
        p.name,
        a.advancements,
        s.stats
      FROM players p
      LEFT JOIN advancements a ON p.uuid = a.uuid
      LEFT JOIN stats s ON p.uuid = s.uuid
      WHERE p.uuid = ?
      `,
      [req.user!.uuid]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Player not found",
      });
    }

    const player = rows[0];

    if (typeof player.advancements === "string") {
      player.advancements = JSON.parse(player.advancements);
    }

    if (typeof player.stats === "string") {
      player.stats = JSON.parse(player.stats);
    }

    res.json(player);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Database error",
    });
  }
});
export default router;
