import mysql from "mysql2/promise";
import "dotenv/config";

const { DB_HOST, DB_USER, DB_NAME, DB_PASS, DB_PORT } = process.env;

if (!DB_HOST || !DB_USER || !DB_NAME || !DB_PASS || !DB_PORT) {
  throw new Error("Missing required database environment variables");
}

export const db = await mysql.createConnection({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASS,
  database: DB_NAME,
  port: Number(DB_PORT) | 3306,
});
