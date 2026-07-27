/**
 * generateDataDictionary.ts
 *
 * Generates three files under db-docs/:
 *   - schema_tables.sql  — CREATE TABLE statements for every user table
 *   - DML.sql            — INSERT statements (up to 100 rows per table)
 *   - schema.md          — Human-readable Markdown reference of the schema
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run db:dump
 *
 * Requires DATABASE_URL to be set in the environment.
 */

import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSchemaSql, listSortedTables, inferredFkMapForTable } from './lib/dataDictionary.js';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL is not set.');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(__dirname, '../../db-docs');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return String(value);
  if (value instanceof Date) return `'${value.toISOString()}'`;
  if (typeof value === 'object') {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function generateDmlSql(client: pg.PoolClient, tables: string[]): Promise<string> {
  const lines: string[] = [];
  lines.push('-- =============================================================');
  lines.push('-- DML.sql — Auto-generated sample data (max 100 rows per table)');
  lines.push(`-- Generated: ${new Date().toISOString()}`);
  lines.push('-- Re-generate: pnpm --filter @workspace/scripts run db:dump');
  lines.push('-- Tables are ordered by FK dependency (referenced tables first).');
  lines.push('-- =============================================================');
  lines.push('');

  for (const table of tables) {
    const pkRes = await client.query<{ column_name: string }>(`
      SELECT kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = $1
      ORDER BY kcu.ordinal_position
    `, [table]);

    const orderBy = pkRes.rows.length > 0
      ? pkRes.rows.map(r => `"${r.column_name}"`).join(', ')
      : '1';

    const dataRes = await client.query(
      `SELECT * FROM "${table}" ORDER BY ${orderBy} LIMIT 100`
    );

    if (dataRes.rows.length === 0) {
      lines.push(`-- Table: ${table} (no rows)`);
      lines.push('');
      continue;
    }

    lines.push(`-- -----------------------------------------------------------`);
    lines.push(`-- Table: ${table} (${dataRes.rows.length} rows)`);
    lines.push(`-- -----------------------------------------------------------`);

    const columns = dataRes.fields.map(f => `"${f.name}"`).join(', ');

    for (const row of dataRes.rows) {
      const values = dataRes.fields.map(f => sqlLiteral(row[f.name])).join(', ');
      lines.push(`INSERT INTO "${table}" (${columns}) VALUES (${values});`);
    }

    lines.push('');
  }

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Markdown dump
// ---------------------------------------------------------------------------

function mdEscape(s: string): string {
  return s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatSampleValue(value: unknown): string {
  if (value === null || value === undefined) return '_null_';
  if (typeof value === 'boolean') return value ? '`true`' : '`false`';
  if (typeof value === 'number') return `\`${value}\``;
  if (value instanceof Date) return `\`${value.toISOString()}\``;
  let str: string;
  if (typeof value === 'object') {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }
  if (str.length > 80) str = str.slice(0, 77) + '…';
  return `\`${mdEscape(str)}\``;
}

function formatDefault(def: string | null): string {
  if (def === null) return '';
  let s = def;
  // Strip noisy ::type casts for readability
  s = s.replace(/::[a-zA-Z_][a-zA-Z0-9_ ]*(\[\])?/g, '');
  if (s.length > 60) s = s.slice(0, 57) + '…';
  return `\`${mdEscape(s)}\``;
}

async function generateSchemaMarkdown(client: pg.PoolClient, tables: string[]): Promise<string> {
  const lines: string[] = [];
  lines.push('# Database Schema');
  lines.push('');
  lines.push('_Auto-generated data dictionary. Do not edit by hand._');
  lines.push('');
  lines.push(`- **Generated:** ${new Date().toISOString()}`);
  lines.push('- **Re-generate:** `pnpm --filter @workspace/scripts run db:dump`');
  lines.push('- **Source files:** [`schema_tables.sql`](./schema_tables.sql), [`DML.sql`](./DML.sql)');
  lines.push('');
  lines.push('## Tables');
  lines.push('');
  for (const table of tables) {
    lines.push(`- [\`${table}\`](#${table.toLowerCase()})`);
  }
  lines.push('');

  for (const table of tables) {
    // Table comment
    const tableCommentRes = await client.query<{ description: string | null }>(`
      SELECT obj_description(c.oid) AS description
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = $1
    `, [table]);
    const tableComment = tableCommentRes.rows[0]?.description ?? null;

    // Columns + per-column descriptions
    const colsRes = await client.query<{
      column_name: string;
      data_type: string;
      character_maximum_length: number | null;
      is_nullable: string;
      column_default: string | null;
      ordinal_position: number;
      description: string | null;
    }>(`
      SELECT
        c.column_name,
        c.data_type,
        c.character_maximum_length,
        c.is_nullable,
        c.column_default,
        c.ordinal_position,
        pgd.description
      FROM information_schema.columns c
      LEFT JOIN pg_catalog.pg_statio_all_tables st
        ON st.schemaname = c.table_schema AND st.relname = c.table_name
      LEFT JOIN pg_catalog.pg_description pgd
        ON pgd.objoid = st.relid AND pgd.objsubid = c.ordinal_position
      WHERE c.table_schema = 'public' AND c.table_name = $1
      ORDER BY c.ordinal_position
    `, [table]);

    // Primary key columns
    const pkRes = await client.query<{ column_name: string }>(`
      SELECT kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = $1
      ORDER BY kcu.ordinal_position
    `, [table]);
    const pkCols = new Set(pkRes.rows.map(r => r.column_name));

    // Foreign keys (single + composite)
    const fkRes = await client.query<{
      column_name: string;
      foreign_table_name: string;
      foreign_column_name: string;
    }>(`
      SELECT
        kcu.column_name,
        ccu.table_name  AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.referential_constraints rc
        ON tc.constraint_name = rc.constraint_name
        AND tc.table_schema = rc.constraint_schema
      JOIN information_schema.constraint_column_usage ccu
        ON rc.unique_constraint_name = ccu.constraint_name
        AND rc.unique_constraint_schema = ccu.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = $1
    `, [table]);
    const fkByCol = new Map<string, { table: string; col: string; inferred?: boolean }>();
    for (const r of fkRes.rows) {
      fkByCol.set(r.column_name, { table: r.foreign_table_name, col: r.foreign_column_name });
    }

    // Merge inferred FKs for columns not already covered by a real constraint
    const realFkColsMd = new Set<string>(fkByCol.keys());
    const inferredFksMd = inferredFkMapForTable(table, realFkColsMd);
    for (const [col, ref] of inferredFksMd) {
      fkByCol.set(col, { table: ref.foreignTable, col: ref.foreignColumn, inferred: true });
    }

    // One sample row for example values
    const orderBy = pkRes.rows.length > 0
      ? pkRes.rows.map(r => `"${r.column_name}"`).join(', ')
      : '1';
    let sampleRow: Record<string, unknown> | null = null;
    let rowCount = 0;
    try {
      const countRes = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM "${table}"`
      );
      rowCount = Number(countRes.rows[0]?.count ?? '0');
      const sampleRes = await client.query(
        `SELECT * FROM "${table}" ORDER BY ${orderBy} LIMIT 1`
      );
      if (sampleRes.rows.length > 0) sampleRow = sampleRes.rows[0];
    } catch {
      // ignore — sample is best-effort
    }

    lines.push(`## ${table}`);
    lines.push('');
    if (tableComment) {
      lines.push(`> ${mdEscape(tableComment)}`);
      lines.push('');
    }
    lines.push(`**Rows:** ${rowCount}`);
    lines.push('');
    lines.push('| Column | Type | Nullable | Default | Key | Description | Sample |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');

    for (const col of colsRes.rows) {
      let typeDef = col.data_type;
      if (col.character_maximum_length) typeDef += `(${col.character_maximum_length})`;

      const tags: string[] = [];
      if (pkCols.has(col.column_name)) tags.push('PK');
      const fk = fkByCol.get(col.column_name);
      if (fk) tags.push(`FK → [\`${fk.table}.${fk.col}\`](#${fk.table.toLowerCase()})`);

      const sample = sampleRow ? formatSampleValue(sampleRow[col.column_name]) : '';

      lines.push([
        `\`${col.column_name}\``,
        `\`${typeDef}\``,
        col.is_nullable === 'YES' ? 'yes' : 'no',
        formatDefault(col.column_default),
        tags.join(', '),
        col.description ? mdEscape(col.description) : '',
        sample,
      ].map(c => ` ${c} `).join('|').replace(/^/, '|') + '|');
    }
    lines.push('');
  }

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const client = await pool.connect();
  try {
    const tables = await listSortedTables(client);

    console.log('Generating schema_tables.sql ...');
    const schemaSql = await generateSchemaSql(client);
    const schemaPath = path.join(OUTPUT_DIR, 'schema_tables.sql');
    fs.writeFileSync(schemaPath, schemaSql, 'utf8');
    console.log(`  Written: ${schemaPath}`);

    console.log('Generating DML.sql ...');
    const dmlSql = await generateDmlSql(client, tables);
    const dmlPath = path.join(OUTPUT_DIR, 'DML.sql');
    fs.writeFileSync(dmlPath, dmlSql, 'utf8');
    console.log(`  Written: ${dmlPath}`);

    console.log('Generating schema.md ...');
    const schemaMd = await generateSchemaMarkdown(client, tables);
    const mdPath = path.join(OUTPUT_DIR, 'schema.md');
    fs.writeFileSync(mdPath, schemaMd, 'utf8');
    console.log(`  Written: ${mdPath}`);

    console.log('Done.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
