import fs from "fs/promises";
import { watch } from "fs";
import path from "path";
import { db } from "../config/db.js";

interface CachePlayer {
  uuid: string;
  name: string;
  expiresOn: string;
}

const syncUserCacheToDB = async (filePath: string) => {
  try {
    const fileContent = await fs.readFile(filePath, "utf-8");
    if (!fileContent.trim()) return;

    const players: CachePlayer[] = JSON.parse(fileContent);
    if (!players.length) return;

    const values = players.map((p) => [p.uuid, p.name, new Date(p.expiresOn)]);

    const query = `
      INSERT INTO players (uuid, name, expires_on)
      VALUES ?
      ON DUPLICATE KEY UPDATE
      name = VALUES(name),
      expires_on = VALUES(expires_on)
    `;

    await db.query(query, [values]);
    console.log(`[Auto-Sync] Successfully synchronized ${players.length} players.`);
  } catch (error) {
    console.error("[Auto-Sync] Error during database synchronization:", error);
  }
};

export const startUserCacheWatcher = (relativeFilePath: string) => {
  const fullPath = path.resolve(process.cwd(), relativeFilePath);
  let debounceTimer: NodeJS.Timeout | null = null;

  console.log(`[Watcher] Watching for changes on: ${fullPath}`);

  syncUserCacheToDB(fullPath);

  watch(fullPath, (eventType) => {
    if (eventType === "change") {
      if (debounceTimer) clearTimeout(debounceTimer);

      debounceTimer = setTimeout(() => {
        console.log("[Watcher] Change detected in usercache.json. Syncing...");
        syncUserCacheToDB(fullPath);
      }, 300);
    }
  });
};
