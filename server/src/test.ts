import Database from "better-sqlite3";

const db = new Database(
  "E:/2025 - mc server/2027/plugins/ajLeaderboards/cache.mv.db",
  {
    readonly: true,
  },
);

const tables = db
  .prepare(
    `
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
  `,
  )
  .all();

console.log(tables);
