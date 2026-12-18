import fs from "fs/promises";
import path from "path";
import { db } from "../config/db.js";

const advancementFolder =
  "E:/2025 - mc server/2027/world_2027/players/advancements";
const statsFolder = "E:/2025 - mc server/2027/world_2027/players/stats";

async function syncFolder(
  folderPath: string,
  tableName: string,
  columnName: string,
) {
  const files = await fs.readdir(folderPath);

  const jsonFiles = files.filter((file) => file.endsWith(".json"));

  for (const file of jsonFiles) {
    try {
      const filePath = path.join(folderPath, file);

      const content = await fs.readFile(filePath, "utf8");
      const jsonData = JSON.parse(content);

      const uuid = path.parse(file).name;

      await db.execute(
        `
        INSERT INTO ${tableName} (uuid, ${columnName})
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE
        ${columnName} = VALUES(${columnName})
        `,
        [uuid, JSON.stringify(jsonData)],
      );
    } catch (error) {
      console.error(`Failed to sync ${file}:`, error);
    }
  }
}

export async function syncMinecraftData() {
  await syncFolder(advancementFolder, "advancements", "advancements");

  await syncFolder(statsFolder, "stats", "stats");

  //console.log("Minecraft data synced.");
}
