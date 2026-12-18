import express from "express";
import cors from "cors";
import "dotenv/config";

import { syncMinecraftData } from "./controller/playerDataToMysql.controller.js";
import { startUserCacheWatcher } from "./controller/player.controller.js";
import minecraftRoute from "./Routes/minecraft.route.js";
import authmeRoute from "./Routes/authme.routes.js";
import { updateServerStats } from "./controller/totalPlayers.controller.js";
import playerRoute from "./Routes/playerRoute.route.js";
import leaderboardRoute from "./Routes/leaderboardRoute.routes.js";

export const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "http://192.168.0.101:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

app.use("/api/server", minecraftRoute);
app.use("/api", authmeRoute);
app.use("/api/players", playerRoute);
app.use("/api/leaderboards", leaderboardRoute);

setInterval(async () => {
  try {
    await syncMinecraftData();
  } catch (error) {
    console.error(error);
  }
}, 60_000);

updateServerStats();

setInterval(async () => {
  await updateServerStats();
}, 60_000);

startUserCacheWatcher("E:/2025 - mc server/2027/usercache.json");
app.listen(Number(process.env.PORT || 3000), () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 3000}`);
});
