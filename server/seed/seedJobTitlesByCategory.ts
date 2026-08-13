import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql, eq, and, inArray } from 'drizzle-orm';
import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';

type CategoryRecord = { code: string; name: string };
type CategoryPayload = {
  agent_hourly: CategoryRecord[];
  exempt_salaried: CategoryRecord[];
  contingent_worker: CategoryRecord[];
};

const EFFECTIVE_DATE = '2026-01-01';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDataPath(): string {
  const candidates = [
    path.join(__dirname, 'jobTitlesByCategoryData.json'),
    path.join(process.cwd(), 'dist', 'jobTitlesByCategoryData.json'),
    path.join(process.cwd(), 'server', 'seed', 'jobTitlesByCategoryData.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

export async function seedJobTitlesByCategory(): Promise<void> {
  const dataPath = resolveDataPath();
  if (!fs.existsSync(dataPath)) {
    console.warn(
      `[job_titles by category] data file not found at ${dataPath}; skipping.`,
    );
    return;
  }

  const payload = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as CategoryPayload;
  const categories: Array<{ key: keyof CategoryPayload; label: string }> = [
    { key: 'agent_hourly', label: 'Agent/Hourly' },
    { key: 'exempt_salaried', label: 'Exempt/Salaried' },
    { key: 'contingent_worker', label: 'Contingent Worker' },
  ];

  const summary: Array<{
    category: string;
    inputRows: number;
    inserted: number;
    updated: number;
    unchanged: number;
  }> = [];

  for (const { key, label } of categories) {
    const records = payload[key] ?? [];
    if (records.length === 0) {
      summary.push({ category: label, inputRows: 0, inserted: 0, updated: 0, unchanged: 0 });
      continue;
    }

    const codes = records.map((r) => r.code);
    const existingRows = await db
      .select({
        code: foundationObjects.code,
        name: foundationObjects.name,
        parentCode: foundationObjects.parentCode,
      })
      .from(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'job_title'),
          inArray(foundationObjects.code, codes),
        ),
      );
    const existingByCode = new Map(existingRows.map((r) => [r.code, r]));

    const values = records.map((r) => ({
      id: `job_title-${r.code}`,
      objectType: 'job_title' as const,
      code: r.code,
      name: r.name,
      parentCode: key,
      metadata: { isActive: true },
      effectiveDate: EFFECTIVE_DATE,
      endDate: null as string | null,
    }));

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
            parentCode: sql`excluded.parent_code`,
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
      if (!existing) {
        inserted += 1;
      } else if (existing.name !== r.name || existing.parentCode !== key) {
        updated += 1;
      } else {
        unchanged += 1;
      }
    }
    summary.push({ category: label, inputRows: records.length, inserted, updated, unchanged });
  }

  console.table(summary);
}
