import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql, eq, and, inArray } from 'drizzle-orm';
import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';

type ImportRecord = {
  code: string;
  name: string;
  metadata: Record<string, unknown>;
};

type ImportPayload = Record<string, ImportRecord[]>;

const EFFECTIVE_DATE = '2026-01-01';
const SOURCE_TAG = 'iqor_foundation_objects_database.xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDataPath(): string {
  const candidates = [
    path.join(__dirname, 'foundationObjectsImportData.json'),
    path.join(process.cwd(), 'dist', 'foundationObjectsImportData.json'),
    path.join(process.cwd(), 'server', 'seed', 'foundationObjectsImportData.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

export async function seedFoundationObjectsImport(): Promise<void> {
  const dataPath = resolveDataPath();
  if (!fs.existsSync(dataPath)) {
    console.warn(
      `[foundation_objects import] data file not found at ${dataPath}; skipping.`,
    );
    return;
  }

  const rawPayload = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as ImportPayload;
  // Defensive guard: `employee_class` is owned by seedReferenceData.ts which
  // uses readable codes (Employee, Intern, ...). If a regenerated workbook
  // ever reintroduces the uppercase variants (EMPLOYEE, INTERN, ...), skip
  // them here so the dropdown does not show duplicates.
  const payload: ImportPayload = { ...rawPayload };
  if ('employee_class' in payload) {
    console.warn(
      '[foundation_objects import] skipping employee_class payload; ' +
        'this object_type is owned by seedReferenceData.ts.',
    );
    delete payload.employee_class;
  }
  const objectTypes = Object.keys(payload);
  console.log(
    `Importing foundation_objects from ${path.basename(dataPath)} ` +
      `(${objectTypes.length} object types)...`,
  );

  const summary: Array<{
    objectType: string;
    inputRows: number;
    inserted: number;
    updated: number;
    unchanged: number;
  }> = [];

  for (const objectType of objectTypes) {
    const records = payload[objectType] ?? [];
    if (records.length === 0) {
      summary.push({ objectType, inputRows: 0, inserted: 0, updated: 0, unchanged: 0 });
      continue;
    }

    const codes = records.map((r) => r.code);
    const existingRows = await db
      .select({
        code: foundationObjects.code,
        name: foundationObjects.name,
        metadata: foundationObjects.metadata,
        effectiveDate: foundationObjects.effectiveDate,
      })
      .from(foundationObjects)
      .where(
        and(eq(foundationObjects.objectType, objectType), inArray(foundationObjects.code, codes)),
      );
    const existingByCode = new Map(existingRows.map((r) => [r.code, r]));

    const values = records.map((r) => {
      const existing = existingByCode.get(r.code);
      const mergedMetadata = {
        ...(existing?.metadata as Record<string, unknown> | null ?? {}),
        ...r.metadata,
        importedFrom: SOURCE_TAG,
      };
      return {
        id: `${objectType}-${r.code}`,
        objectType,
        code: r.code,
        name: r.name,
        metadata: mergedMetadata,
        effectiveDate: EFFECTIVE_DATE,
        endDate: null as string | null,
      };
    });

    const batchSize = 100;
    for (let i = 0; i < values.length; i += batchSize) {
      const batch = values.slice(i, i + batchSize);
      await db
        .insert(foundationObjects)
        .values(batch)
        .onConflictDoUpdate({
          target: [foundationObjects.objectType, foundationObjects.code],
          set: {
            name: sql`excluded.name`,
            metadata: sql`excluded.metadata`,
            effectiveDate: sql`excluded.effective_date`,
            endDate: sql`null`,
            updatedAt: sql`now()`,
          },
        });
    }

    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    for (const r of records) {
      const existing = existingByCode.get(r.code);
      if (!existing) inserted += 1;
      else if (existing.name !== r.name) updated += 1;
      else unchanged += 1;
    }
    summary.push({
      objectType,
      inputRows: records.length,
      inserted,
      updated,
      unchanged,
    });
  }

  console.table(summary);

  const totalsByType = await db
    .select({
      objectType: foundationObjects.objectType,
      total: sql<number>`count(*)::int`,
    })
    .from(foundationObjects)
    .where(inArray(foundationObjects.objectType, objectTypes))
    .groupBy(foundationObjects.objectType);

  console.log(
    'foundation_objects totals after import:',
    Object.fromEntries(totalsByType.map((r) => [r.objectType, r.total])),
  );

  // Backfill effective_date on any pre-existing rows of these object_types
  // that were inserted by older seeds without one.
  const backfillResult = await db
    .update(foundationObjects)
    .set({ effectiveDate: EFFECTIVE_DATE })
    .where(
      and(
        inArray(foundationObjects.objectType, objectTypes),
        sql`${foundationObjects.effectiveDate} is null`,
      ),
    )
    .returning({ id: foundationObjects.id });
  if (backfillResult.length > 0) {
    console.log(
      `[foundation_objects import] backfilled effective_date on ${backfillResult.length} legacy row(s).`,
    );
  }

  for (const t of objectTypes) {
    const dupes = await db
      .select({
        code: foundationObjects.code,
        c: sql<number>`count(*)::int`,
      })
      .from(foundationObjects)
      .where(eq(foundationObjects.objectType, t))
      .groupBy(foundationObjects.code)
      .having(sql`count(*) > 1`);
    if (dupes.length > 0) {
      console.warn(`[foundation_objects import] duplicate codes in ${t}:`, dupes);
    }
    const missingEffective = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, t),
          sql`${foundationObjects.effectiveDate} is null`,
        ),
      );
    if ((missingEffective[0]?.c ?? 0) > 0) {
      console.warn(
        `[foundation_objects import] ${missingEffective[0].c} ${t} rows missing effective_date`,
      );
    }
    const stuckEndDate = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, t),
          sql`${foundationObjects.endDate} is not null`,
        ),
      );
    if ((stuckEndDate[0]?.c ?? 0) > 0) {
      console.warn(
        `[foundation_objects import] ${stuckEndDate[0].c} ${t} rows have a non-null end_date (expected null).`,
      );
    }
  }
}
