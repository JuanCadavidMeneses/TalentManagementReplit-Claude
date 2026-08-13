/**
 * Seeds country-specific candidate field schemas + pay component catalogs +
 * picklist catalogs into `foundation_objects`. The source of truth is the
 * workbook `attached_assets/Country_Specific_Fields_*.xlsx`, converted into
 * `server/seed/countryFieldSchemaData.json` (one-time sidecar).
 *
 * Sidecar shape:
 *   {
 *     countries: {
 *       [ISO3]: {
 *         country: 'USA',
 *         sections: {
 *           additionalInfo: { title, fields: Field[] } | null,
 *           address:        { title, fields: Field[] } | null,
 *           nationalIds:    { title, fields: Field[] } | null,
 *           contact:        { title, fields: Field[] } | null,
 *         },
 *         nationalIdTypes: { code, name, displayFormat?, regex? }[],
 *         payComponents: PayComponent[],
 *       }
 *     },
 *     picklistCatalogs: { [picklistCode]: { code, name, ...meta }[] }
 *   }
 *
 *   Field = {
 *     key: string,            // camelCase identifier
 *     label: string,
 *     type: 'text'|'numeric'|'picklist'|'yearPicklist'|'boolean'|'date',
 *     required: boolean,
 *     picklistCode?: string,  // foundation_objects object_type to fetch options from
 *     validation?: string,    // free text from workbook
 *     digitsMin?, digitsMax?, displayFormat?, validationFormatExample?,
 *   }
 *
 *   PayComponent = { id, code, name, frequencyCode, frequencyName, currency,
 *                    defaultOnOffer, removable, isRecurring }
 *
 * Foundation object types written:
 *   - candidate_field_schema  (one row per country; metadata = full schema)
 *   - pay_component_catalog   (one row per (country, payComponentCode); parent_code = country)
 *   - <picklistCode>          (one row per picklist value; one object_type per picklist)
 *
 * Destructive paths are gated behind SEED_RESET=1, matching other seeds.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql, eq, and, inArray, notInArray } from 'drizzle-orm';
import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';

type FieldDef = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  picklistCode?: string;
  validation?: string;
  digitsMin?: number;
  digitsMax?: number;
  displayFormat?: string;
  validationFormatExample?: string;
};

type SectionDef = { title: string; fields: FieldDef[] } | null;

type CountrySchema = {
  country: string;
  sections: {
    additionalInfo: SectionDef;
    address: SectionDef;
    nationalIds: SectionDef;
    contact: SectionDef;
  };
  nationalIdTypes: Array<{
    code: string;
    name: string | null;
    displayFormat?: string | null;
    regex?: string | null;
  }>;
  payComponents: Array<{
    id: number | null;
    code: string;
    name: string;
    frequencyCode: string | null;
    frequencyName: string | null;
    currency: string | null;
    defaultOnOffer: boolean;
    removable: boolean;
    isRecurring: boolean;
  }>;
};

type CatalogEntry = { code: string; name?: string; [k: string]: unknown };

type Payload = {
  generatedFrom: string;
  generatedAt: string;
  countries: Record<string, CountrySchema>;
  picklistCatalogs: Record<string, CatalogEntry[]>;
};

const EFFECTIVE_DATE = '2026-01-01';
const SOURCE_TAG = 'Country_Specific_Fields.xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDataPath(): string {
  const candidates = [
    path.join(__dirname, 'countryFieldSchemaData.json'),
    path.join(process.cwd(), 'dist', 'countryFieldSchemaData.json'),
    path.join(process.cwd(), 'server', 'seed', 'countryFieldSchemaData.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

async function upsertRows(
  objectType: string,
  rows: Array<{
    code: string;
    name: string;
    metadata: Record<string, unknown>;
    parentCode?: string | null;
    parentType?: string | null;
  }>,
): Promise<{ inserted: number; updated: number }> {
  if (rows.length === 0) return { inserted: 0, updated: 0 };
  const codes = rows.map((r) => r.code);
  const existing = await db
    .select({ code: foundationObjects.code })
    .from(foundationObjects)
    .where(and(eq(foundationObjects.objectType, objectType), inArray(foundationObjects.code, codes)));
  const existingSet = new Set(existing.map((e) => e.code));

  const values = rows.map((r) => ({
    id: `${objectType}-${r.code}`,
    objectType,
    code: r.code,
    name: r.name,
    parentCode: r.parentCode ?? null,
    parentType: r.parentType ?? null,
    metadata: { ...r.metadata, importedFrom: SOURCE_TAG },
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
          parentType: sql`excluded.parent_type`,
          metadata: sql`excluded.metadata`,
          effectiveDate: sql`excluded.effective_date`,
          endDate: sql`null`,
          updatedAt: sql`now()`,
        },
      });
  }

  let inserted = 0;
  let updated = 0;
  for (const r of rows) {
    if (existingSet.has(r.code)) updated += 1;
    else inserted += 1;
  }
  return { inserted, updated };
}

export async function seedCountryFieldSchemas(): Promise<void> {
  const dataPath = resolveDataPath();
  if (!fs.existsSync(dataPath)) {
    console.warn(
      `[country_field_schema] sidecar not found at ${dataPath}; skipping.`,
    );
    return;
  }

  const payload = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as Payload;
  const countries = Object.keys(payload.countries);
  const picklistCodes = Object.keys(payload.picklistCatalogs);

  // --- Assertions: catch schema drift before we ever write to the DB ---
  const errors: string[] = [];
  const picklistTypes = new Set(['picklist', 'yearPicklist']);
  for (const country of countries) {
    const cs = payload.countries[country];
    for (const [sectionName, section] of Object.entries(cs.sections)) {
      if (!section) continue;
      for (const f of section.fields) {
        if (f.picklistCode && !picklistTypes.has(f.type)) {
          errors.push(
            `${country}.${sectionName}.${f.key}: picklistCode set but type="${f.type}" (must be picklist|yearPicklist)`,
          );
        }
        if (f.picklistCode && !payload.picklistCatalogs[f.picklistCode]) {
          errors.push(
            `${country}.${sectionName}.${f.key}: picklistCode "${f.picklistCode}" has no catalog`,
          );
        }
      }
    }
    const nits = cs.nationalIdTypes ?? [];
    if (nits.length > 0) {
      const pcode = `national_id_type_${country.toLowerCase()}`;
      const pl = payload.picklistCatalogs[pcode] ?? [];
      const plByCode = new Map(pl.map((p) => [p.code, p as Record<string, unknown>]));
      for (const n of nits) {
        const p = plByCode.get(n.code);
        if (!p) {
          errors.push(
            `${country}.nationalIdTypes: code "${n.code}" missing from picklist "${pcode}"`,
          );
          continue;
        }
        for (const k of ['regex', 'displayFormat', 'name'] as const) {
          const a = (n as Record<string, unknown>)[k] ?? null;
          const b = (p as Record<string, unknown>)[k] ?? null;
          if (a !== b) {
            errors.push(
              `${country}.nationalIdTypes[${n.code}].${k} drift: ${JSON.stringify(a)} vs picklist ${JSON.stringify(b)}`,
            );
          }
        }
      }
    }
  }
  if (errors.length > 0) {
    throw new Error(
      `[country_field_schema] sidecar validation failed:\n  - ${errors.join('\n  - ')}`,
    );
  }

  console.log(
    `Seeding country field schemas: ${countries.length} countries, ` +
      `${picklistCodes.length} picklist catalogs...`,
  );

  const seedReset = process.env['SEED_RESET'] === '1';

  // 1) Picklist catalogs (one object_type per picklist code).
  const picklistSummary: Array<{ picklist: string; rows: number; inserted: number; updated: number }> = [];
  for (const code of picklistCodes) {
    const items = payload.picklistCatalogs[code] ?? [];
    const rows = items.map((item, idx) => ({
      code: item.code,
      name: (item.name ?? item.code) as string,
      metadata: { sortOrder: idx, ...item },
    }));
    const { inserted, updated } = await upsertRows(code, rows);
    picklistSummary.push({ picklist: code, rows: rows.length, inserted, updated });

    if (seedReset && rows.length > 0) {
      const keepCodes = rows.map((r) => r.code);
      await db
        .delete(foundationObjects)
        .where(
          and(
            eq(foundationObjects.objectType, code),
            notInArray(foundationObjects.code, keepCodes),
          ),
        );
    }
  }

  // 2) Pay component catalog (one row per (country, payComponentCode)).
  let payInserted = 0;
  let payUpdated = 0;
  const payRows: Array<{
    code: string;
    name: string;
    parentCode: string;
    parentType: string;
    metadata: Record<string, unknown>;
  }> = [];
  for (const country of countries) {
    const cs = payload.countries[country];
    for (const pc of cs.payComponents) {
      payRows.push({
        code: `${country}__${pc.code}`,
        name: pc.name,
        parentCode: country,
        parentType: 'country',
        metadata: {
          country,
          payComponentCode: pc.code,
          payComponentId: pc.id,
          frequencyCode: pc.frequencyCode,
          frequencyName: pc.frequencyName,
          currency: pc.currency,
          defaultOnOffer: pc.defaultOnOffer,
          removable: pc.removable,
          isRecurring: pc.isRecurring,
        },
      });
    }
  }
  const payRes = await upsertRows('pay_component_catalog', payRows);
  payInserted = payRes.inserted;
  payUpdated = payRes.updated;
  if (seedReset && payRows.length > 0) {
    const keepCodes = payRows.map((r) => r.code);
    await db
      .delete(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'pay_component_catalog'),
          notInArray(foundationObjects.code, keepCodes),
        ),
      );
  }

  // 3) candidate_field_schema — one row per country, full schema in metadata.
  const schemaRows = countries.map((country) => {
    const cs = payload.countries[country];
    return {
      code: country,
      name: country,
      parentCode: null,
      parentType: null,
      metadata: {
        country,
        sections: cs.sections,
        nationalIdTypes: cs.nationalIdTypes,
        payComponentCodes: cs.payComponents.map((pc) => pc.code),
      },
    };
  });
  const schemaRes = await upsertRows('candidate_field_schema', schemaRows);

  console.log('[country_field_schema] candidate_field_schema:', schemaRes);
  console.log('[country_field_schema] pay_component_catalog:', {
    rows: payRows.length,
    inserted: payInserted,
    updated: payUpdated,
  });
  console.table(picklistSummary);
}
