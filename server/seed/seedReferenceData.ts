import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';
import { sql, and, eq, notInArray, inArray } from 'drizzle-orm';

/**
 * Seeds dropdown / lookup reference data into foundation_objects.
 *
 * These are the canonical values used by the client UI for dropdowns and
 * filter pickers. Previously each list was hardcoded in component files.
 *
 * Idempotent: safe to run on every boot. Uses ON CONFLICT (id) DO UPDATE so
 * additions or label edits flow through on the next restart.
 */
export async function seedReferenceData() {
  console.log('Seeding reference / lookup data (idempotent)...');

  const objects: Array<{
    id: string;
    objectType: string;
    code: string;
    name: string;
    parentCode?: string;
    parentType?: string;
    metadata?: any;
  }> = [];

  const add = (objectType: string, items: Array<string | { code: string; name?: string; metadata?: any }>) => {
    items.forEach((raw, idx) => {
      const item = typeof raw === 'string' ? { code: raw, name: raw } : raw;
      objects.push({
        id: `${objectType}-${item.code}`,
        objectType,
        code: item.code,
        name: item.name ?? item.code,
        metadata: { sortOrder: idx, ...(item.metadata ?? {}) },
      });
    });
  };

  add('requisition_status', ['Cancelled', 'Closed', 'Rejected', 'Open', 'Pending Approval']);
  // Posting status display labels (used by the Requisitions filter dropdowns).
  // Note: these are display-only labels; the underlying requisitions.posting_status
  // column still stores the canonical 'Externally Posted' / 'Internally Posted' /
  // 'Not Posted' values. The Requisitions table renders chips per-posting-type
  // (with " - Remote" suffix) using the derived postingStatusLabels field.
  add('posting_status', ['Not Posted', 'Internal', 'Internal - Remote', 'External', 'External - Remote']);
  add('employee_class', ['Employee', 'Intern', 'Temporary/Seasonal', 'Contingent']);
  add('confidential_employee_class', ['Full-Time', 'Part-Time', 'Contract', 'Temporary']);
  add('work_shift', ['Day Shift', 'Evening Shift', 'Mid Shift', 'Overnight Shift', 'Weekend Shift']);

  add('language_requirement', [
    'English',
    'French',
    'French/English',
    'Other',
    'Polish',
    'Spanish',
    'Spanish/English',
  ]);

  add('competency_indicator', [
    { code: 'LD', name: 'Leading Department (LD)' },
    { code: 'LO', name: 'Leading One Self (LO)' },
    { code: 'LT', name: 'Leading Team (LT)' },
    { code: 'LV', name: 'Leading Vision (LV)' },
    { code: 'NA', name: 'Not Applicable (NA)' },
    { code: 'UPS', name: 'Leading Upper Team (UPS)' },
  ]);
  add('sla_target', [
    { code: '30', name: '30 days' },
    { code: '60', name: '60 days' },
    { code: '90', name: '90 days' },
  ]);

  add('salutation', ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.']);
  add('suffix', ['Jr.', 'Sr.', 'II', 'III', 'IV']);
  add('gender', ['Male', 'Female', 'Other', 'Prefer not to say']);
  add('marital_status', ['Single', 'Married', 'Divorced', 'Widowed']);
  add('language', [
    'Spanish', 'English', 'French', 'German', 'Portuguese',
    'Italian', 'Mandarin', 'Japanese', 'Arabic', 'Hindi', 'Tagalog',
  ]);
  add('relationship', ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Other']);

  add('priority', ['High', 'Medium', 'Low']);
  add('years_of_experience', ['1-2 years', '3-5 years', '5+ years']);
  add('notice_period', ['Immediate', '15 days', '30 days']);
  add('candidate_source', ['LinkedIn', 'Indeed', 'JobStreet', 'Referral', 'Company Website', 'Glassdoor']);

  add('candidate_stage', [
    { code: 'Prescreening', metadata: { defaultSubStatus: 'Pending review' } },
    { code: 'Preoffer Docs', metadata: { defaultSubStatus: 'Pending documents' } },
    { code: 'Verbal Offer', metadata: { defaultSubStatus: 'Verbal offer pending' } },
    { code: 'Recruiter Interview', metadata: { defaultSubStatus: 'Interview scheduled' } },
    { code: 'Manager Interview', metadata: { defaultSubStatus: 'Interview scheduled' } },
    { code: 'Offer (Legal)', metadata: { defaultSubStatus: 'Offer pending' } },
    { code: 'PreOnboarding', metadata: { defaultSubStatus: 'Pending start' } },
    { code: 'Background Check', metadata: { defaultSubStatus: 'Pending submission' } },
    { code: 'PreHire Validation', metadata: { defaultSubStatus: 'Pending validation' } },
    { code: 'Ready for Hire', metadata: { defaultSubStatus: 'Cleared for hire' } },
    { code: 'New Hire', metadata: { defaultSubStatus: 'Hired' } },
    { code: 'Rejected / Withdraw', metadata: { defaultSubStatus: 'Candidate withdrew' } },
  ]);

  add('geo_pay_component', [
    { code: 'PHL', name: 'Philippines', metadata: { currency: 'PHP', defaultSalary: 25000, salaryRangeMin: 18000, salaryRangeMax: 40000 } },
    { code: 'USA', name: 'United States', metadata: { currency: 'USD', defaultSalary: 3200, salaryRangeMin: 2800, salaryRangeMax: 5500 } },
    { code: 'CAN', name: 'Canada', metadata: { currency: 'CAD', defaultSalary: 3500, salaryRangeMin: 3000, salaryRangeMax: 5500 } },
    { code: 'MEX', name: 'Mexico', metadata: { currency: 'MXN', defaultSalary: 18000, salaryRangeMin: 14000, salaryRangeMax: 28000 } },
    { code: 'PAN', name: 'Panama', metadata: { currency: 'USD', defaultSalary: 1500, salaryRangeMin: 1200, salaryRangeMax: 2500 } },
    { code: 'COL', name: 'Colombia', metadata: { currency: 'COP', defaultSalary: 3000000, salaryRangeMin: 2200000, salaryRangeMax: 5000000 } },
    { code: 'TTO', name: 'Trinidad', metadata: { currency: 'TTD', defaultSalary: 9000, salaryRangeMin: 7000, salaryRangeMax: 14000 } },
    { code: 'POL', name: 'Poland', metadata: { currency: 'PLN', defaultSalary: 7500, salaryRangeMin: 5500, salaryRangeMax: 12000 } },
    { code: 'EGY', name: 'Egypt', metadata: { currency: 'EGP', defaultSalary: 15000, salaryRangeMin: 10000, salaryRangeMax: 25000 } },
    { code: 'IND', name: 'India', metadata: { currency: 'INR', defaultSalary: 30000, salaryRangeMin: 22000, salaryRangeMax: 50000 } },
    { code: 'AUS', name: 'Australia', metadata: { currency: 'AUD', defaultSalary: 5500, salaryRangeMin: 4500, salaryRangeMax: 8000 } },
    { code: 'HKG', name: 'Hong Kong', metadata: { currency: 'HKD', defaultSalary: 20000, salaryRangeMin: 16000, salaryRangeMax: 32000 } },
  ]);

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
          updatedAt: sql`now()`,
        },
      });
  }

  // One-time migration: rewrite legacy `work_shift` values on requisitions to
  // the new restricted set, and remove obsolete `work_shift` foundation_object
  // rows so the dropdown only shows the five allowed options. Idempotent.
  await db.execute(sql`
    UPDATE requisitions SET work_shift = CASE work_shift
      WHEN 'Night Shift' THEN 'Overnight Shift'
      WHEN 'Graveyard' THEN 'Overnight Shift'
      WHEN 'Rotating' THEN 'Evening Shift'
      WHEN 'Split Shift' THEN 'Evening Shift'
      WHEN 'Flexible' THEN 'Day Shift'
      ELSE work_shift
    END
    WHERE work_shift IN ('Night Shift', 'Graveyard', 'Rotating', 'Split Shift', 'Flexible')
  `);

  const workShiftIds = objects
    .filter((o) => o.objectType === 'work_shift')
    .map((o) => o.id);
  if (workShiftIds.length > 0) {
    await db
      .delete(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'work_shift'),
          notInArray(foundationObjects.id, workShiftIds),
        ),
      );
  }

  // Remove obsolete competency_indicator rows (replaced with new "Leading ..." values).
  const competencyIds = objects
    .filter((o) => o.objectType === 'competency_indicator')
    .map((o) => o.id);
  if (competencyIds.length > 0) {
    await db
      .delete(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'competency_indicator'),
          notInArray(foundationObjects.id, competencyIds),
        ),
      );
  }

  // Remove obsolete posting_status rows (e.g. legacy 'Both Posted'). The
  // 'Both' posting option has been retired; only Not Posted, Externally
  // Posted, and Internally Posted remain valid.
  const postingStatusIds = objects
    .filter((o) => o.objectType === 'posting_status')
    .map((o) => o.id);
  if (postingStatusIds.length > 0) {
    await db
      .delete(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'posting_status'),
          notInArray(foundationObjects.id, postingStatusIds),
        ),
      );
  }

  // Remove obsolete language_requirement rows (e.g. Tagalog, Mandarin,
  // Bilingual - English/Tagalog, etc.) that are no longer in the canonical
  // 7-option list. Existing requisitions that still reference these legacy
  // values continue to display them via the "stored value fallback" MenuItem
  // in RequisitionDetail.
  const languageIds = objects
    .filter((o) => o.objectType === 'language_requirement')
    .map((o) => o.id);
  if (languageIds.length > 0) {
    await db
      .delete(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, 'language_requirement'),
          notInArray(foundationObjects.id, languageIds),
        ),
      );
  }

  // Remove legacy uppercase employee_class rows that were inserted by
  // seedFoundationObjectsImport from the Excel workbook. The readable codes
  // above (Employee, Intern, Temporary/Seasonal, Contingent) are the source
  // of truth; the uppercase variants (EMPLOYEE, INTERN, TEMPORARY_SEASONAL,
  // CONTINGENT) caused duplicate options in the Employee Class dropdown.
  // Idempotent: runs unconditionally so existing dev/prod DBs heal on boot.
  //
  // Step 1: map any existing domain rows that still reference the uppercase
  // codes onto their readable equivalents before deleting the lookup rows.
  // Only `requisitions.employee_class` is a stored column; the candidates
  // table has no employee_class column at this time.
  await db.execute(sql`
    UPDATE requisitions SET employee_class = CASE employee_class
      WHEN 'EMPLOYEE' THEN 'Employee'
      WHEN 'INTERN' THEN 'Intern'
      WHEN 'TEMPORARY_SEASONAL' THEN 'Temporary/Seasonal'
      WHEN 'CONTINGENT' THEN 'Contingent'
      ELSE employee_class
    END
    WHERE employee_class IN ('EMPLOYEE', 'INTERN', 'TEMPORARY_SEASONAL', 'CONTINGENT')
  `);

  // Step 2: delete the legacy uppercase lookup rows now that nothing
  // references them.
  const legacyEmployeeClassCodes = ['EMPLOYEE', 'INTERN', 'TEMPORARY_SEASONAL', 'CONTINGENT'];
  await db
    .delete(foundationObjects)
    .where(
      and(
        eq(foundationObjects.objectType, 'employee_class'),
        inArray(foundationObjects.code, legacyEmployeeClassCodes),
      ),
    );

  // Step 3: post-migration assertion — log a warning if any rows somehow
  // still reference the legacy codes (should always be zero).
  const remaining = await db
    .select({ c: sql<number>`count(*)::int` })
    .from(foundationObjects)
    .where(
      and(
        eq(foundationObjects.objectType, 'employee_class'),
        inArray(foundationObjects.code, legacyEmployeeClassCodes),
      ),
    );
  if ((remaining[0]?.c ?? 0) > 0) {
    console.warn(
      `[reference data] ${remaining[0].c} legacy uppercase employee_class lookup row(s) still present after cleanup.`,
    );
  }
  const remainingRefs = await db.execute(sql`
    SELECT COUNT(*)::int AS c FROM requisitions
    WHERE employee_class IN ('EMPLOYEE', 'INTERN', 'TEMPORARY_SEASONAL', 'CONTINGENT')
  `);
  const refCount = Number((remainingRefs.rows?.[0] as { c?: number } | undefined)?.c ?? 0);
  if (refCount > 0) {
    console.warn(
      `[reference data] ${refCount} requisition(s) still reference legacy uppercase employee_class codes after migration.`,
    );
  }

  console.log(`Reference data seeded: ${objects.length} lookup rows`);
}
