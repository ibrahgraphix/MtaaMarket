// src/utils/db.ts
import { Pool } from "pg";
import { config } from "../config";

const useConnectionString = !!config.databaseUrl;

const pool = useConnectionString
  ? new Pool({
      connectionString: config.databaseUrl,
      // Supabase requires SSL; ensure pg uses it, but avoid strict certificate rejection in dev
      ssl: { rejectUnauthorized: false },
    })
  : new Pool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      max: config.db.maxOpenConns,
      // optional pool settings
      idleTimeoutMillis: config.db.connMaxLifetimeMin * 60 * 1000,
      ssl: { rejectUnauthorized: false },
    });

// Debug: Log config used on startup
console.log("DB Config Used:", {
  usingConnectionString: useConnectionString,
  user: useConnectionString ? "From URL (prefixed)" : config.db.user,
  host: useConnectionString ? "From URL" : config.db.host,
  port: useConnectionString ? 5432 : config.db.port, // Assume 5432 for URL
});

// optional: log when pool emits errors
pool.on("error", (err) => {
  console.error("Unexpected error on idle Postgres client", err);
  // process.exit(-1); // optional: crash on pool error in production
});

/**
 * Simple wrapper to run queries with typed result if desired.
 * Usage: const { rows } = await db.query('SELECT * FROM sellers WHERE id = $1', [id]);
 */
export async function query<T = any>(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query<T>(text, params);
    const duration = Date.now() - start;
    // Optional: console.log('executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (err: any) {
    console.error("Query Error Details:", {
      code: err.code,
      message: err.message,
      errno: err.errno,
      hostname: err.hostname || "unknown",
      query: text.substring(0, 50) + "...", // Truncate for log
    });
    throw err;
  }
}

// Test connection on startup with more context
query("SELECT NOW()")
  .then(() => console.log("DB Ready - Connection successful!"))
  .catch((err: any) => {
    console.error("DB Connection Failed on Startup:", {
      message: err.message,
      code: err.code,
      errno: err.errno,
      hostname: err.hostname,
      suggestion:
        err.code === "ENOTFOUND"
          ? "Check project ref, region, or network/DNS."
          : "Verify password/SSL.",
    });
    // Don't crash server, but log prominently
  });

export default pool;
