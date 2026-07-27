/**
 * checkDataDictionary.ts
 *
 * Verifies that db-docs/schema_tables.sql is in sync with the live database
 * schema. Exits non-zero (with a clear error message) when drift is detected
 * so it can be wired into a pre-commit hook or CI step.
 *
 * The "-- Generated: <timestamp>" header line is ignored when comparing,
 * since it changes on every run and is not meaningful drift.
 *
 * DML.sql is intentionally NOT checked here: sample data shifts whenever
 * developers exercise the app locally and would create constant false
 * positives. Schema drift is what we actually need to catch.
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run db:check
 *
 * Requires DATABASE_URL to be set in the environment.
 */

import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSchemaSql } from './lib/dataDictionary.js';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL is not set.');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(__dirname, '../../db-docs/schema_tables.sql');

function stripGeneratedHeader(sql: string): string {
  return sql
    .split('\n')
    .filter(line => !line.startsWith('-- Generated:'))
    .join('\n');
}

async function main() {
  if (!fs.existsSync(SCHEMA_PATH)) {
    console.error(`ERROR: ${SCHEMA_PATH} does not exist.`);
    console.error('Run: pnpm --filter @workspace/scripts run db:dump');
    process.exit(1);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  let freshSql: string;
  try {
    freshSql = await generateSchemaSql(client);
  } finally {
    client.release();
    await pool.end();
  }

  const onDisk = fs.readFileSync(SCHEMA_PATH, 'utf8');

  if (stripGeneratedHeader(onDisk) === stripGeneratedHeader(freshSql)) {
    console.log('db-docs/schema_tables.sql is up to date.');
    return;
  }

  console.error('');
  console.error('==============================================================');
  console.error(' Data dictionary is OUT OF SYNC with the live database schema.');
  console.error('==============================================================');
  console.error('');
  console.error('The committed db-docs/schema_tables.sql does not match what');
  console.error('the generator would produce against the current database.');
  console.error('');
  console.error('To fix this, run:');
  console.error('  pnpm --filter @workspace/scripts run db:dump');
  console.error('');
  console.error('Then stage the updated files in db-docs/ and commit again.');
  console.error('');
  process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
