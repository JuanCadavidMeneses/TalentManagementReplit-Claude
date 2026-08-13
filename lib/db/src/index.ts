import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const isProd = process.env.NODE_ENV === "production";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PGPOOL_MAX ?? 10),
  idleTimeoutMillis: Number(process.env.PGPOOL_IDLE_MS ?? 30_000),
  connectionTimeoutMillis: Number(process.env.PGPOOL_CONN_MS ?? 5_000),
  ssl:
    process.env.PGSSL === "1" || (isProd && process.env.PGSSL !== "0")
      ? { rejectUnauthorized: false }
      : undefined,
});

pool.on("error", (err) => {
  console.error("[pg.Pool] idle client error", err);
});

let shutdownRegistered = false;
function registerShutdown() {
  if (shutdownRegistered) return;
  shutdownRegistered = true;
  const shutdown = async (signal: string) => {
    try {
      console.log(`[pg.Pool] received ${signal}, draining pool...`);
      await pool.end();
    } catch (e) {
      console.error("[pg.Pool] error during pool.end()", e);
    }
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
registerShutdown();

export const db = drizzle(pool, { schema });

/**
 * Idempotent DB extras (triggers, etc.) that Drizzle's schema declarations
 * cannot express. Safe to call on every boot — uses CREATE OR REPLACE and
 * conditional CREATE TRIGGER.
 */
export async function applyDbExtras(): Promise<void> {
  // Generic updated_at trigger function.
  await db.execute(sql`
    CREATE OR REPLACE FUNCTION public.set_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  const tablesWithUpdatedAt = [
    "requisitions",
    "candidates",
    "job_postings",
    "foundation_objects",
    "letter_templates",
  ];
  for (const t of tablesWithUpdatedAt) {
    await db.execute(sql.raw(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger
          WHERE tgname = 'trg_${t}_set_updated_at'
        ) THEN
          CREATE TRIGGER trg_${t}_set_updated_at
          BEFORE UPDATE ON public.${t}
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
        END IF;
      END $$;
    `));
  }
}

/**
 * Critical-column drift check. Runs at startup in production to surface
 * schema drift between the Drizzle schema and the live database BEFORE
 * the app starts taking traffic and silently 500-ing on every request.
 *
 * This is intentionally read-only (queries `information_schema.columns`).
 * It does NOT issue DDL — per the database skill, production schema
 * changes flow exclusively through Replit's Publish-time diff. If this
 * check fails, the fix is to re-publish.
 */
const CRITICAL_COLUMNS: Array<{ table: string; column: string }> = [
  { table: "candidates", column: "domain_id" },
  { table: "candidates", column: "vendor" },
  { table: "candidates", column: "is_confidential" },
  { table: "candidates", column: "deleted_at" },
  { table: "requisitions", column: "deleted_at" },
  { table: "requisitions", column: "approval_interactions" },
  { table: "requisitions", column: "job_posting_history" },
  { table: "requisitions", column: "nesting_start_date" },
  { table: "requisitions", column: "nesting_end_date" },
  { table: "job_postings", column: "deleted_at" },
  { table: "job_postings", column: "is_remote" },
  { table: "letter_templates", column: "deleted_at" },
  { table: "salary_calculator_config", column: "geo_code" },
  { table: "salary_calculator_config", column: "config" },
];

export async function assertCriticalColumns(): Promise<void> {
  const missing: string[] = [];
  for (const { table, column } of CRITICAL_COLUMNS) {
    const res = await db.execute<{ exists: number }>(sql`
      SELECT 1 AS exists FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${table}
        AND column_name = ${column}
      LIMIT 1
    `);
    if (res.rows.length === 0) {
      missing.push(`${table}.${column}`);
    }
  }
  if (missing.length > 0) {
    const msg =
      `[db] Production schema drift detected — missing columns: ${missing.join(", ")}. ` +
      `The deployed code references columns the production database does not have. ` +
      `Fix: re-publish from Replit so the Publish flow diffs dev → prod and applies the missing columns. ` +
      `Do NOT run drizzle-kit push against production directly.`;
    throw new Error(msg);
  }
}

export * from "./schema";
