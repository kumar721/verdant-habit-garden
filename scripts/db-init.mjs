import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const { Pool } = pg;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL is missing. Copy .env.example to .env.local and configure PostgreSQL.");
    process.exit(1);
  }

  const schemaPath = path.resolve(process.cwd(), "db", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });

  try {
    console.log("Initializing Verdant PostgreSQL schema...");
    await pool.query(sql);
    console.log("Schema initialized successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Schema init failed:", err.message || err);
  process.exit(1);
});
