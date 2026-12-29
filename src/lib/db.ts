import { Pool, type PoolClient, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __verdantPgPool: Pool | undefined;
}

export class DatabaseNotConfiguredError extends Error {
  constructor(message = "DATABASE_URL is not configured. Copy .env.example to .env.local and add your PostgreSQL connection string.") {
    super(message);
    this.name = "DatabaseNotConfiguredError";
  }
}

export class DatabaseSchemaMissingError extends Error {
  constructor(message = "PostgreSQL tables are not initialized yet. Run `npm run db:setup` to create tables and seed starter plants.") {
    super(message);
    this.name = "DatabaseSchemaMissingError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  if (!global.__verdantPgPool) {
    const useSsl = process.env.DATABASE_SSL === "true";
    global.__verdantPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }
  return global.__verdantPgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  const pool = getPool();
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export function classifyDbError(err: unknown): {
  code: "DB_NOT_CONFIGURED" | "DB_SCHEMA_MISSING" | "DB_UNREACHABLE" | "DB_AUTH_FAILED" | "DB_ERROR";
  message: string;
} {
  if (err instanceof DatabaseNotConfiguredError) {
    return { code: "DB_NOT_CONFIGURED", message: err.message };
  }
  if (err instanceof DatabaseSchemaMissingError) {
    return { code: "DB_SCHEMA_MISSING", message: err.message };
  }
  const pgErr = err as { code?: string; message?: string };
  if (pgErr?.code === "42P01") {
    return {
      code: "DB_SCHEMA_MISSING",
      message: "Database tables are missing. Run `npm run db:setup` to initialize PostgreSQL.",
    };
  }
  if (pgErr?.code === "28P01" || pgErr?.code === "28000") {
    return {
      code: "DB_AUTH_FAILED",
      message: "PostgreSQL authentication failed. Double-check the username and password in DATABASE_URL.",
    };
  }
  if (pgErr?.code === "ECONNREFUSED" || pgErr?.code === "ENOTFOUND" || pgErr?.code === "3D000") {
    return {
      code: "DB_UNREACHABLE",
      message:
        pgErr.code === "3D000"
          ? "Target PostgreSQL database does not exist yet. Create it or update DATABASE_URL, then run `npm run db:setup`."
          : "Could not reach PostgreSQL at DATABASE_URL. Make sure the PostgreSQL service is running.",
    };
  }
  return {
    code: "DB_ERROR",
    message: pgErr?.message || "Unexpected database error.",
  };
}
