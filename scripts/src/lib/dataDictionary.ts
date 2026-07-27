/**
 * Shared data-dictionary helpers used by both:
 *   - generateDataDictionary.ts (writes db-docs/schema_tables.sql + DML.sql)
 *   - checkDataDictionary.ts    (verifies schema_tables.sql is up to date)
 */

import type pg from 'pg';

// ---------------------------------------------------------------------------
// Inferred foreign-key relationships
//
// The live Postgres database has no FOREIGN KEY constraints, and the Drizzle
// schema does not declare .references() either.  The map below captures the
// logical relationships so they can be surfaced in the generated docs without
// touching the actual schema.
//
// Real DB-declared FKs (if any are added later) always take precedence and are
// emitted as genuine REFERENCES clauses.  Entries in this map only fill gaps
// where no real constraint exists.
// ---------------------------------------------------------------------------

export interface InferredFk {
  table: string;
  column: string;
  foreignTable: string;
  foreignColumn: string;
}

export const INFERRED_FKS: InferredFk[] = [
  { table: 'candidate_communications', column: 'candidate_id', foreignTable: 'candidates',    foreignColumn: 'id' },
  { table: 'candidate_documents',      column: 'candidate_id', foreignTable: 'candidates',    foreignColumn: 'id' },
  { table: 'candidate_offers',         column: 'candidate_id', foreignTable: 'candidates',    foreignColumn: 'id' },
  { table: 'candidate_tasks',          column: 'candidate_id', foreignTable: 'candidates',    foreignColumn: 'id' },
  { table: 'candidate_timeline',       column: 'candidate_id', foreignTable: 'candidates',    foreignColumn: 'id' },
  { table: 'candidates',               column: 'requisition_id', foreignTable: 'requisitions', foreignColumn: 'requisition_id' },
];

/**
 * Returns a lookup map of inferred FKs for a specific table,
 * keyed by local column name.  Only entries that do not already
 * have a real DB-declared FK (provided in `realFkCols`) are included.
 */
export function inferredFkMapForTable(
  tableName: string,
  realFkCols: Set<string>,
): Map<string, { foreignTable: string; foreignColumn: string }> {
  const result = new Map<string, { foreignTable: string; foreignColumn: string }>();
  for (const entry of INFERRED_FKS) {
    if (entry.table === tableName && !realFkCols.has(entry.column)) {
      result.set(entry.column, { foreignTable: entry.foreignTable, foreignColumn: entry.foreignColumn });
    }
  }
  return result;
}

/**
 * Topological sort of tables based on FK dependencies.
 * Tables with no dependencies come first; dependents come after.
 * Any cycles or unresolved deps fall back to alphabetical order.
 */
export function topoSort(tables: string[], fkEdges: Map<string, Set<string>>): string[] {
  const visited = new Set<string>();
  const sorted: string[] = [];

  function visit(table: string, chain: Set<string>) {
    if (visited.has(table)) return;
    if (chain.has(table)) return; // cycle guard
    chain.add(table);
    const deps = fkEdges.get(table) ?? new Set();
    for (const dep of [...deps].sort()) {
      visit(dep, chain);
    }
    chain.delete(table);
    visited.add(table);
    sorted.push(table);
  }

  for (const table of [...tables].sort()) {
    visit(table, new Set());
  }

  return sorted;
}

export async function listSortedTables(client: pg.PoolClient): Promise<string[]> {
  const tablesRes = await client.query<{ table_name: string }>(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);
  const allTables = tablesRes.rows.map(r => r.table_name);

  const allFkRes = await client.query<{
    table_name: string;
    foreign_table_name: string;
  }>(`
    SELECT DISTINCT
      tc.table_name,
      ccu.table_name AS foreign_table_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.referential_constraints rc
      ON tc.constraint_name = rc.constraint_name
      AND tc.table_schema = rc.constraint_schema
    JOIN information_schema.constraint_column_usage ccu
      ON rc.unique_constraint_name = ccu.constraint_name
      AND rc.unique_constraint_schema = ccu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
  `);

  const fkEdges = new Map<string, Set<string>>();
  for (const row of allFkRes.rows) {
    if (!fkEdges.has(row.table_name)) fkEdges.set(row.table_name, new Set());
    fkEdges.get(row.table_name)!.add(row.foreign_table_name);
  }

  // Incorporate inferred FK edges so the topological sort respects them too
  const tableSet = new Set(allTables);
  for (const entry of INFERRED_FKS) {
    if (!tableSet.has(entry.table) || !tableSet.has(entry.foreignTable)) continue;
    if (!fkEdges.has(entry.table)) fkEdges.set(entry.table, new Set());
    fkEdges.get(entry.table)!.add(entry.foreignTable);
  }

  return topoSort(allTables, fkEdges);
}

export async function generateSchemaSql(client: pg.PoolClient): Promise<string> {
  const lines: string[] = [];
  lines.push('-- =============================================================');
  lines.push('-- schema_tables.sql — Auto-generated data dictionary');
  lines.push(`-- Generated: ${new Date().toISOString()}`);
  lines.push('-- Re-generate: pnpm --filter @workspace/scripts run db:dump');
  lines.push('-- -------------------------------------------------------------');
  lines.push('-- NOTE: Lines marked "-- REFERENCES ..." are inferred FK');
  lines.push('-- annotations for documentation purposes only. They reflect');
  lines.push('-- logical relationships that exist in application code but are');
  lines.push('-- NOT enforced as real database constraints. Bare REFERENCES');
  lines.push('-- clauses (without a leading comment marker) indicate real');
  lines.push('-- DB-level foreign key constraints.');
  lines.push('-- =============================================================');
  lines.push('');

  const tables = await listSortedTables(client);

  // Validate: warn about any expected Drizzle tables missing from the DB
  const knownDrizzleTables = [
    'candidates', 'candidate_timeline', 'candidate_documents', 'candidate_offers',
    'candidate_communications', 'candidate_tasks', 'requisitions', 'foundation_objects',
  ];
  const dbTableSet = new Set(tables);
  for (const t of knownDrizzleTables) {
    if (!dbTableSet.has(t)) {
      console.warn(`  WARN: Expected Drizzle table "${t}" not found in database.`);
    }
  }

  for (const table of tables) {
    lines.push(`-- -----------------------------------------------------------`);
    lines.push(`-- Table: ${table}`);
    lines.push(`-- -----------------------------------------------------------`);
    lines.push(`CREATE TABLE IF NOT EXISTS "${table}" (`);

    const colsRes = await client.query<{
      column_name: string;
      data_type: string;
      character_maximum_length: number | null;
      is_nullable: string;
      column_default: string | null;
    }>(`
      SELECT
        column_name,
        data_type,
        character_maximum_length,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = $1
      ORDER BY ordinal_position
    `, [table]);

    const pkRes = await client.query<{ column_name: string; constraint_name: string }>(`
      SELECT kcu.column_name, tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = $1
      ORDER BY kcu.ordinal_position
    `, [table]);
    const pkCols = pkRes.rows.map(r => r.column_name);
    const pkIsComposite = pkCols.length > 1;

    const uqRes = await client.query<{ column_name: string; constraint_name: string }>(`
      SELECT kcu.column_name, tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'UNIQUE'
        AND tc.table_schema = 'public'
        AND tc.table_name = $1
      ORDER BY tc.constraint_name, kcu.ordinal_position
    `, [table]);

    const uqByName = new Map<string, string[]>();
    for (const row of uqRes.rows) {
      if (!uqByName.has(row.constraint_name)) uqByName.set(row.constraint_name, []);
      uqByName.get(row.constraint_name)!.push(row.column_name);
    }
    const inlineUqCols = new Set<string>();
    const compositeUqConstraints: { name: string; cols: string[] }[] = [];
    for (const [name, cols] of uqByName) {
      if (cols.length === 1) {
        inlineUqCols.add(cols[0]);
      } else {
        compositeUqConstraints.push({ name, cols });
      }
    }

    const fkRes = await client.query<{
      column_name: string;
      foreign_table_name: string;
      foreign_column_name: string;
      constraint_name: string;
    }>(`
      SELECT
        kcu.column_name,
        ccu.table_name  AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        tc.constraint_name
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
      ORDER BY tc.constraint_name, kcu.ordinal_position
    `, [table]);

    type FkGroup = { name: string; localCols: string[]; foreignTable: string; foreignCols: string[] };
    const fkByName = new Map<string, FkGroup>();
    for (const row of fkRes.rows) {
      if (!fkByName.has(row.constraint_name)) {
        fkByName.set(row.constraint_name, {
          name: row.constraint_name,
          localCols: [],
          foreignTable: row.foreign_table_name,
          foreignCols: [],
        });
      }
      const g = fkByName.get(row.constraint_name)!;
      g.localCols.push(row.column_name);
      g.foreignCols.push(row.foreign_column_name);
    }

    const inlineFkMap = new Map<string, FkGroup>();
    const compositeFkConstraints: FkGroup[] = [];
    for (const [, g] of fkByName) {
      if (g.localCols.length === 1) {
        inlineFkMap.set(g.localCols[0], g);
      } else {
        compositeFkConstraints.push(g);
      }
    }

    // Build inferred FK map for columns not covered by a real constraint
    const realFkCols = new Set<string>(inlineFkMap.keys());
    for (const fk of compositeFkConstraints) {
      for (const c of fk.localCols) realFkCols.add(c);
    }
    const inferredFkMap = inferredFkMapForTable(table, realFkCols);

    const colDefs: string[] = [];
    const pkColSet = new Set(pkCols);

    for (const col of colsRes.rows) {
      let typeDef = col.data_type.toUpperCase();
      if (col.character_maximum_length) {
        typeDef += `(${col.character_maximum_length})`;
      }

      let def = `  "${col.column_name}" ${typeDef}`;

      if (col.column_default !== null) {
        def += ` DEFAULT ${col.column_default}`;
      }

      if (col.is_nullable === 'NO') {
        def += ' NOT NULL';
      }

      if (!pkIsComposite && pkColSet.has(col.column_name)) {
        def += ' PRIMARY KEY';
      }

      if (inlineUqCols.has(col.column_name)) {
        def += ' UNIQUE';
      }

      const fk = inlineFkMap.get(col.column_name);
      if (fk) {
        // Real DB constraint — emit as genuine REFERENCES clause
        def += ` REFERENCES "${fk.foreignTable}"("${fk.foreignCols[0]}")`;
      } else {
        const inferredFk = inferredFkMap.get(col.column_name);
        if (inferredFk) {
          // Inferred / documentation-only — emit as a comment so the file
          // remains executable against a DB without these constraints.
          // The trailing comma (from the colDefs join) is placed BEFORE the
          // comment marker so the line reads: `... NOT NULL, -- REFERENCES ...`
          // without an extra comma at the end of the comment text.
          def += ` -- REFERENCES "${inferredFk.foreignTable}"("${inferredFk.foreignColumn}")`;
        }
      }

      colDefs.push(def);
    }

    if (pkIsComposite) {
      colDefs.push(`  PRIMARY KEY (${pkCols.map(c => `"${c}"`).join(', ')})`);
    }

    for (const uq of compositeUqConstraints) {
      colDefs.push(`  CONSTRAINT "${uq.name}" UNIQUE (${uq.cols.map(c => `"${c}"`).join(', ')})`);
    }

    for (const fk of compositeFkConstraints) {
      const localCols = fk.localCols.map(c => `"${c}"`).join(', ');
      const foreignCols = fk.foreignCols.map(c => `"${c}"`).join(', ');
      colDefs.push(
        `  CONSTRAINT "${fk.name}" FOREIGN KEY (${localCols}) REFERENCES "${fk.foreignTable}" (${foreignCols})`
      );
    }

    // Join column definitions, placing the separator comma before any inline
    // "-- REFERENCES" comment so the comma does not end up inside the comment text.
    const joinedColDefs = colDefs
      .map((def, i) => {
        if (i === colDefs.length - 1) return def; // last entry — no trailing comma
        const commentIdx = def.indexOf(' -- REFERENCES');
        if (commentIdx !== -1) {
          // comma goes between the SQL clause and the documentation comment
          return def.slice(0, commentIdx) + ',' + def.slice(commentIdx);
        }
        return def + ',';
      })
      .join('\n');
    lines.push(joinedColDefs);
    lines.push(');');
    lines.push('');
  }

  return lines.join('\n');
}
