import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const { Client } = pg;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL is missing in .env.local");
    process.exit(1);
  }

  const parsed = new URL(databaseUrl);
  const targetDb = parsed.pathname.replace(/^\//, "");
  if (!targetDb || !/^[a-zA-Z0-9_]+$/.test(targetDb)) {
    console.error("ERROR: Invalid database name in DATABASE_URL:", targetDb);
    process.exit(1);
  }

  parsed.pathname = "/postgres";
  const adminClient = new Client({
    connectionString: parsed.toString(),
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });

  await adminClient.connect();
  try {
    const check = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [targetDb]
    );
    if (check.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${targetDb}"`);
      console.log(`Created database "${targetDb}".`);
    } else {
      console.log(`Database "${targetDb}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }
}

main().catch((err) => {
  console.error("Database create failed:", err.message || err);
  process.exit(1);
});
