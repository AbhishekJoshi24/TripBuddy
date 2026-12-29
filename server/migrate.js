import "dotenv/config";
import { migrateDatabase, pool } from "./db.js";

try {
  await migrateDatabase();
  console.log("Database schema is up to date.");
} catch (error) {
  console.error("Database migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
