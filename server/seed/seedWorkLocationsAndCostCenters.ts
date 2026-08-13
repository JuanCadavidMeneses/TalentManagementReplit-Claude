import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Sample lead-day overrides per cost center code so the
// "Cost Center -> Target Hire Date" auto-suggestion is visible in the demo.
// Cost centers not listed here fall back to DEFAULT_LEAD_DAYS.
const DEFAULT_LEAD_DAYS = 30;
const COST_CENTER_LEAD_DAYS_OVERRIDES: Record<string, number> = {
  PH990001: 14,
  PH990002: 21,
  PH990003: 45,
  PH990004: 7,
  PH990005: 60,
  PH990006: 14,
  PH990007: 45,
};

interface WLEntry {
  code: string;
  name: string;
  countryCode: string;
  city: string;
  stateCode: string;
  stateName: string;
  address1: string;
  legalEntityCode: string;
  requisitionOwnerDomainId?: string;
}

interface CCEntry {
  code: string;
  name: string;
  description: string;
  profitCenterCode: string;
  verticalCode: string;
  workLocationCode: string;
  effectiveDate: string;
  endDate: string;
}

export async function seedWorkLocationsAndCostCenters() {
  console.log('Seeding work locations and cost centers (idempotent)...');

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const dataPath = path.join(__dirname, 'foundationObjectsData.json');
  const rawData = fs.readFileSync(dataPath, 'utf8');
  const data: { workLocations: WLEntry[]; costCenters: CCEntry[] } = JSON.parse(rawData);

  const objects: Array<{
    id: string;
    objectType: string;
    code: string;
    name: string;
    parentCode?: string;
    parentType?: string;
    metadata?: any;
    effectiveDate?: string;
    endDate?: string;
  }> = [];

  {
    data.workLocations.forEach(wl => {
      objects.push({
        id: `wl-${wl.code}`,
        objectType: 'work_location',
        code: wl.code,
        name: wl.name,
        parentCode: wl.countryCode,
        parentType: 'country',
        metadata: {
          city: wl.city,
          stateCode: wl.stateCode,
          stateName: wl.stateName,
          address1: wl.address1,
          legalEntityCode: wl.legalEntityCode,
          requisitionOwnerDomainId: wl.requisitionOwnerDomainId,
        },
      });
    });
    console.log(`Preparing ${data.workLocations.length} work locations...`);
  }

  {
    data.costCenters.forEach(cc => {
      objects.push({
        id: `cc-${cc.code}`,
        objectType: 'cost_center',
        code: cc.code,
        name: cc.name,
        parentCode: cc.profitCenterCode,
        parentType: 'profit_center',
        metadata: {
          description: cc.description,
          verticalCode: cc.verticalCode,
          workLocationCode: cc.workLocationCode,
          leadDays: COST_CENTER_LEAD_DAYS_OVERRIDES[cc.code] ?? DEFAULT_LEAD_DAYS,
        },
        effectiveDate: cc.effectiveDate || undefined,
        endDate: cc.endDate || undefined,
      });
    });
    console.log(`Preparing ${data.costCenters.length} cost centers...`);
  }

  if (objects.length === 0) return;

  const batchSize = 50;
  for (let i = 0; i < objects.length; i += batchSize) {
    const batch = objects.slice(i, i + batchSize);
    await db
      .insert(foundationObjects)
      .values(batch)
      .onConflictDoUpdate({
        target: foundationObjects.id,
        set: {
          objectType: sql`excluded.object_type`,
          code: sql`excluded.code`,
          name: sql`excluded.name`,
          parentCode: sql`excluded.parent_code`,
          parentType: sql`excluded.parent_type`,
          metadata: sql`excluded.metadata`,
          effectiveDate: sql`excluded.effective_date`,
          endDate: sql`excluded.end_date`,
          updatedAt: sql`now()`,
        },
      });
  }

  console.log(`Work locations & cost centers seeded: ${objects.length} records`);
}
