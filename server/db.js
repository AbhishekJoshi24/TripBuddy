import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to start the API.");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

export async function migrateDatabase() {
  const migrationPath = fileURLToPath(
    new URL("./migrations/001_initial_schema.sql", import.meta.url)
  );
  const migration = await readFile(migrationPath, "utf8");
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(730016201)");
    await client.query(migration);
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(730016201)");
    } finally {
      client.release();
    }
  }
}
