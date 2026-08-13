import { CandidateStorage, CandidateOfferStorage, db } from '../storage.js';
import {
  candidates as candidatesTable,
  candidateOffers as candidateOffersTable,
  candidateDocuments as candidateDocumentsTable,
  candidateCommunications as candidateCommunicationsTable,
  candidateTimeline as candidateTimelineTable,
  candidateTasks as candidateTasksTable,
  requisitions as requisitionsTable,
} from '@workspace/db/schema';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';

/**
 * Idempotent status overrides for the Candidates List chip module on the
 * CONTINGENT WORKER requisitions (56011, 56012 — and 56017 via
 * seedExtraContingentExamples). These reqs surface their candidates directly as
 * CAND-* rows, so to show one example of each chip combination the UI maps to
 * (Profile Created, PreHire Validation Completed, Hired) we override two of
 * their CAND-* rows here.
 *
 * Scope note: this intentionally does NOT touch the 9-stage requisitions
 * (56001-56010). Those are Talent Pipeline / Confidential reqs whose CAND-*
 * rows must keep the lifecycle stages assigned by the main seed loop
 * (`PreHire Validation` / `Ready for Hire`) so the Talent Pipeline stage
 * buckets and sub-status dropdowns render in-range. The Confidential chip list
 * reads separate CONF-* rows (seeded by seedConfidentialCandidates), so no
 * CAND-* override is needed for 56009/56010 here.
 *
 * IMPORTANT: We deliberately do NOT touch the `New Hire`-stage candidate for
 * any requisition — the Requisitions Tracker's "Hired" column counts
 * `status === 'New Hire'`, and the acceptance criteria require those tracker
 * counts to remain unchanged.
 */
async function applyContingentStatusExamples(): Promise<void> {
  // Mirror the candNum sequencing in the main seed loop. The REQS array
  // defines insertion order; stageCount per req is 9 for full reqs and 5 for
  // 56011/56012. Candidates are numbered CAND-001..CAND-100 in that order.
  const REQ_STAGE_COUNTS: Array<{ reqId: string; count: number }> = [
    { reqId: '56001', count: 9 },
    { reqId: '56002', count: 9 },
    { reqId: '56003', count: 9 },
    { reqId: '56004', count: 9 },
    { reqId: '56005', count: 9 },
    { reqId: '56006', count: 9 },
    { reqId: '56007', count: 9 },
    { reqId: '56008', count: 9 },
    { reqId: '56009', count: 9 },
    { reqId: '56010', count: 9 },
    { reqId: '56011', count: 5 },
    { reqId: '56012', count: 5 },
  ];

  type Override = { candidateId: string; status: string; subStatus: string };
  const overrides: Override[] = [];
  let n = 0;
  for (const { count } of REQ_STAGE_COUNTS) {
    if (count === 5) {
      // 5-stage contingent reqs (56011, 56012) have no New Hire candidate, so
      // tracker hired count is 0 today and stays 0 after overrides. We surface
      // the two upper chips so the Candidates List shows the full set of states.
      overrides.push({
        candidateId: `CAND-${String(n + 4).padStart(3, '0')}`,
        status: 'PreHire Validation Completed',
        subStatus: 'PreHire Validation Completed',
      });
      overrides.push({
        candidateId: `CAND-${String(n + 5).padStart(3, '0')}`,
        status: 'Hired',
        subStatus: 'Hired',
      });
    }
    // 9-stage reqs (56001-56010): no override — their CAND-* rows keep the
    // main-loop lifecycle stages so the Talent Pipeline renders in-range.
    n += count;
  }

  let updated = 0;
  for (const o of overrides) {
    const result = await db
      .update(candidatesTable)
      .set({ status: o.status, subStatus: o.subStatus, updatedAt: new Date() })
      .where(eq(candidatesTable.candidateId, o.candidateId))
      .returning({ id: candidatesTable.id });
    if (result.length > 0) updated++;
  }
  if (updated > 0) {
    console.log(
      `Candidate status examples applied: ${updated}/${overrides.length} contingent candidates updated.`,
    );
  }
}

/**
 * Idempotent reconcile for Exempt-category requisitions whose candidates were
 * seeded (before req 56005 was added to the seed's isExemptReq list) with the
 * Agent/Hourly offer-docs lifecycle ("Preoffer Docs" / "Verbal Offer") instead
 * of the interview lifecycle. The Talent Pipeline picks the stepper flow from
 * the requisition CATEGORY at runtime (Exempt -> interview cards), so any
 * candidate stuck on an offer-docs stage drops out of the stepper sum and makes
 * the per-requisition "X Candidates" badge exceed the summed stepper cards.
 *
 * Positionally, the two offer-docs stages map 1:1 onto the two interview stages
 * (Preoffer Docs -> Recruiter Interview, Verbal Offer -> Manager Interview).
 * Only rows on Exempt reqs sitting on those two statuses match, so once
 * corrected this is a no-op; the interview flow never produces those statuses
 * via the UI, so it cannot revert legitimate user edits.
 */
async function reconcileExemptOfferDocsStages(): Promise<void> {
  const EXEMPT_REQ_IDS = ['56005'];
  const STAGE_FIXES: Array<{ from: string; to: string; subStatus: string }> = [
    { from: 'Preoffer Docs', to: 'Recruiter Interview', subStatus: 'Recruiter interview' },
    { from: 'Verbal Offer', to: 'Manager Interview', subStatus: 'Manager interview' },
  ];

  let updated = 0;
  for (const reqId of EXEMPT_REQ_IDS) {
    for (const fix of STAGE_FIXES) {
      const result = await db
        .update(candidatesTable)
        .set({ status: fix.to, subStatus: fix.subStatus, updatedAt: new Date() })
        .where(
          and(
            eq(candidatesTable.requisitionId, reqId),
            eq(candidatesTable.status, fix.from),
          ),
        )
        .returning({ id: candidatesTable.id });
      updated += result.length;
    }
  }
  if (updated > 0) {
    console.log(
      `Exempt offer-docs stage reconcile: ${updated} candidate(s) moved to the interview lifecycle.`,
    );
  }
}

/**
 * Idempotent additive seeder for contingent worker requisitions whose
 * candidates are NOT created by the main seedCandidates() loop (which is
 * hard-coded to 56001-56012). Currently covers 56017, a Contingent Worker
 * requisition seeded by seedRequisitions.ts with 0 candidates by default.
 *
 * For each entry, this inserts up to 3 candidates if they do not already
 * exist (looked up by candidateId), giving the Candidates List one example
 * per status chip: Profile Created, PreHire Validation Completed, Hired.
 *
 * Uses candidate IDs in a dedicated prefix range (CAND-CW-<reqId>-<NN>) so
 * it never collides with the main loop's CAND-001..CAND-100 sequence and
 * stays safe even if TARGET_CANDIDATE_COUNT changes.
 */
async function seedExtraContingentExamples(): Promise<void> {
  const EXTRA_REQS: Array<{ reqId: string }> = [
    { reqId: '56017' },
  ];

  const STAGE_DEFS: Array<{ suffix: string; status: string; subStatus: string; documentStatus: string }> = [
    { suffix: '01', status: 'Prescreening', subStatus: 'Pending review', documentStatus: 'Pending (3)' },
    { suffix: '02', status: 'PreHire Validation Completed', subStatus: 'PreHire Validation Completed', documentStatus: 'Completed' },
    { suffix: '03', status: 'Hired', subStatus: 'Hired', documentStatus: 'Completed' },
  ];

  const { RequisitionStorage } = await import('../storage.js');
  let createdTotal = 0;
  for (const { reqId } of EXTRA_REQS) {
    const req = await RequisitionStorage.getByRequisitionId(reqId);
    if (!req) {
      console.log(`Extra contingent examples: requisition ${reqId} not found, skipping.`);
      continue;
    }

    for (const def of STAGE_DEFS) {
      const candidateId = `CAND-CW-${reqId}-${def.suffix}`;
      const existing = await db
        .select({ id: candidatesTable.id })
        .from(candidatesTable)
        .where(eq(candidatesTable.candidateId, candidateId))
        .limit(1);
      if (existing.length > 0) continue;

      const firstName = ['Alex', 'Jordan', 'Taylor'][Number(def.suffix) - 1] ?? 'Casey';
      const lastName = ['Rivera', 'Mendoza', 'Sullivan'][Number(def.suffix) - 1] ?? 'Quinn';

      await db.insert(candidatesTable).values({
        id: crypto.randomUUID(),
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${reqId}@example.com`,
        phone: `+63-917-555-${reqId.slice(-3)}${def.suffix}`,
        fullName: `${firstName} ${lastName}`,
        candidateId,
        requisitionId: reqId,
        applicationId: `${reqId}${def.suffix}`,
        applicationDate: new Date().toISOString().split('T')[0],
        requisitionOwner: req.requisitionOwner ?? 'Unassigned',
        hiringManager: req.hiringManager ?? 'Unassigned',
        client: req.client ?? 'Contingent Client',
        workLocation: req.location ?? 'Unspecified',
        targetHireDate: req.targetHireDate ?? '2025-07-15',
        status: def.status,
        subStatus: def.subStatus,
        documentStatus: def.documentStatus,
        firstName,
        lastName,
        preferredName: firstName,
        currentJobTitle: req.jobTitle ?? 'Contractor',
        currentCompany: 'Accenture',
        yearsOfExperience: '3-5 years',
        currentSalary: '₱40,000/mo',
        expectedSalary: '₱45,000/mo',
        noticePeriod: '30 days',
        positionApplied: req.jobTitle ?? 'Contractor',
        functionalArea: req.functionalArea ?? 'Operations',
        geoRegion: 'PHL',
        gender: Number(def.suffix) % 2 === 0 ? 'Female' : 'Male',
        maritalStatus: 'Single',
        primaryLanguage: 'English',
        countryOfBirth: 'Philippines',
        nationality: 'Filipino',
        city: 'Davao City',
        state: 'Davao del Sur',
        postalCode: `8000${def.suffix}`,
        skills: ['Quality Assurance', 'Testing', 'Communication'],
        emergencyContacts: [
          {
            name: `Emergency ${firstName}`,
            relationship: 'Parent',
            phone: '+63-917-000-0000',
            email: '',
          },
        ],
        source: 'Referral',
        recruiter: req.primaryRecruiter ?? req.requisitionOwner ?? 'Recruiter',
        priority: 'Medium',
      });
      createdTotal++;
    }
  }

  if (createdTotal > 0) {
    console.log(
      `Extra contingent candidate examples inserted: ${createdTotal} candidates across ${EXTRA_REQS.length} requisition(s).`,
    );
  }
}

/**
 * Idempotent additive seeder for Agent/Hourly requisitions seeded by
 * seedAdditionalRequisitions.ts (56019-56039) which otherwise have zero
 * candidates. The Requisitions list (Candidates and Hired columns) was
 * empty for these reqs because no candidate rows existed.
 *
 * For each entry we insert up to 3 candidates if missing (looked up by
 * candidateId), giving the Requisitions tracker:
 *   - 1 candidate in an early stage (Prescreening) so "Candidates" count > 0
 *   - 1 candidate in a mid stage (PreHire Validation)
 *   - 1 candidate in `New Hire` so the "Hired" badge shows
 *
 * Uses a dedicated CAND-AH-<reqId>-<NN> prefix so it never collides with
 * the main loop's CAND-001..CAND-100 sequence.
 */
async function seedExtraAgentHourlyExamples(): Promise<void> {
  const EXTRA_REQS: Array<{ reqId: string }> = [
    { reqId: '56019' },
    { reqId: '56026' },
    { reqId: '56030' },
    { reqId: '56035' },
  ];

  const STAGE_DEFS: Array<{ suffix: string; status: string; subStatus: string; documentStatus: string }> = [
    { suffix: '01', status: 'Prescreening', subStatus: 'Apply / Prescreening', documentStatus: 'Pending (3)' },
    { suffix: '02', status: 'PreHire Validation', subStatus: 'PreHire validation', documentStatus: 'Pending (1)' },
    { suffix: '03', status: 'New Hire', subStatus: 'Hired', documentStatus: 'Completed' },
  ];

  const FIRST = ['Avery', 'Jordan', 'Riley', 'Morgan', 'Quinn', 'Skyler'];
  const LAST = ['Bautista', 'Castillo', 'Domingo', 'Esteban', 'Fajardo', 'Gomez'];

  const { RequisitionStorage } = await import('../storage.js');
  let createdTotal = 0;
  for (const { reqId } of EXTRA_REQS) {
    const req = await RequisitionStorage.getByRequisitionId(reqId);
    if (!req) {
      console.log(`Extra Agent/Hourly examples: requisition ${reqId} not found, skipping.`);
      continue;
    }

    for (const def of STAGE_DEFS) {
      const candidateId = `CAND-AH-${reqId}-${def.suffix}`;
      const existing = await db
        .select({ id: candidatesTable.id })
        .from(candidatesTable)
        .where(eq(candidatesTable.candidateId, candidateId))
        .limit(1);
      if (existing.length > 0) continue;

      const idx = Number(def.suffix) - 1;
      const firstName = FIRST[idx % FIRST.length] ?? 'Casey';
      const lastName = LAST[idx % LAST.length] ?? 'Quinn';

      await db.insert(candidatesTable).values({
        id: crypto.randomUUID(),
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${reqId}@example.com`,
        phone: `+63-917-444-${reqId.slice(-3)}${def.suffix}`,
        fullName: `${firstName} ${lastName}`,
        candidateId,
        requisitionId: reqId,
        applicationId: `${reqId}${def.suffix}`,
        applicationDate: new Date().toISOString().split('T')[0],
        requisitionOwner: req.requisitionOwner ?? 'Unassigned',
        hiringManager: req.hiringManager ?? 'Unassigned',
        client: req.client ?? 'Client',
        workLocation: req.location ?? 'Unspecified',
        targetHireDate: req.targetHireDate ?? '2025-07-15',
        status: def.status,
        subStatus: def.subStatus,
        documentStatus: def.documentStatus,
        firstName,
        lastName,
        preferredName: firstName,
        currentJobTitle: req.jobTitle ?? 'Agent',
        currentCompany: 'Concentrix',
        yearsOfExperience: '1-2 years',
        currentSalary: '₱22,000/mo',
        expectedSalary: '₱28,000/mo',
        noticePeriod: '15 days',
        positionApplied: req.jobTitle ?? 'Agent',
        functionalArea: req.functionalArea ?? 'Operations',
        geoRegion: 'PHL',
        gender: Number(def.suffix) % 2 === 0 ? 'Female' : 'Male',
        maritalStatus: 'Single',
        primaryLanguage: 'English',
        countryOfBirth: 'Philippines',
        nationality: 'Filipino',
        city: 'Manila',
        state: 'Metro Manila',
        postalCode: `1000${def.suffix}`,
        skills: ['Customer Service', 'Communication'],
        emergencyContacts: [
          {
            name: `Emergency ${firstName}`,
            relationship: 'Parent',
            phone: '+63-917-000-0000',
            email: '',
          },
        ],
        source: 'Indeed',
        recruiter: req.primaryRecruiter ?? req.requisitionOwner ?? 'Recruiter',
        priority: 'Medium',
      });
      createdTotal++;
    }
  }

  if (createdTotal > 0) {
    console.log(
      `Extra Agent/Hourly candidate examples inserted: ${createdTotal} candidates across ${EXTRA_REQS.length} requisition(s).`,
    );
  }
}

/**
 * Seeds Agent/Hourly (Talent Pipeline > "Hourly / Agent Candidates") example
 * candidates for EVERY iQor country so the Country dropdown surfaces results for
 * each option. The Talent Pipeline typology view only shows candidates that are
 * (a) on an Open requisition and (b) whose requisition is Agent/Hourly
 * (non-confidential, category not Exempt/Contingent Worker). The Country filter
 * keys on the candidate's geoRegion / countryOfResidence (ISO3, case-insensitive).
 *
 * Countries that already have an Open Agent/Hourly requisition reuse it; the rest
 * get a minimal Open Agent/Hourly requisition created here (req IDs 56061-56068)
 * so their candidates appear in the typology stepper. Three candidates per
 * country span Prescreening / PreHire Validation / New Hire — all valid
 * Agent/Hourly stepper stages, so the badge==stepper invariant holds.
 *
 * Idempotent: requisitions are looked up by requisitionId and candidates by
 * candidateId (CAND-AHC-<ISO3>-<NN>); nothing is mutated or deleted.
 */
async function seedAgentHourlyCountryExamples(): Promise<void> {
  type CountryDef = {
    code: string;
    name: string;
    workLocation: string;
    city: string;
    state: string;
    currency: string;
    // A pre-existing seeded Open Agent/Hourly requisition to reuse when eligible.
    // Omitted for countries that have no seeded Agent/Hourly req.
    preferredReqId?: string;
    // A dedicated requisition this seed owns and creates on demand — used as the
    // primary req (countries with no preferred) or as a fallback when the
    // preferred req is missing/ineligible. Guarantees the FK target always exists.
    ownReqId: string;
    client: string;
    region: string;
    // Canonical foundation_objects profit_center code for the own req.
    profitCenter: string;
  };

  const COUNTRY_DEFS: CountryDef[] = [
    { code: 'AUS', name: 'Australia', workLocation: 'AUVI01', city: 'Melbourne', state: 'Victoria', currency: 'AUD', ownReqId: '56061', client: 'PINNACLE INSURANCE', region: 'APAC', profitCenter: 'HMA' },
    { code: 'CAN', name: 'Canada', workLocation: 'CAON02', city: 'Markham', state: 'Ontario', currency: 'CAD', ownReqId: '56062', client: 'NORTHERN TELECOM', region: 'NA', profitCenter: 'BELL' },
    { code: 'COL', name: 'Colombia', workLocation: 'COAN01', city: 'Bogota', state: 'Bogota D.C.', currency: 'COP', preferredReqId: '56021', ownReqId: '56069', client: 'PINNACLE INSURANCE', region: 'LATAM', profitCenter: 'HMA' },
    { code: 'EGY', name: 'Egypt', workLocation: 'EGCA01', city: 'Cairo', state: 'Cairo', currency: 'EGP', ownReqId: '56063', client: 'NILE COMMUNICATIONS', region: 'MEA', profitCenter: 'WALMARTEGY' },
    { code: 'HKG', name: 'Hong Kong', workLocation: 'HKKC01', city: 'Hong Kong', state: 'Kowloon', currency: 'HKD', ownReqId: '56065', client: 'PACIFIC RIM SERVICES', region: 'APAC', profitCenter: 'HONGKONG' },
    { code: 'IND', name: 'India', workLocation: 'INUP01', city: 'Noida', state: 'Uttar Pradesh', currency: 'INR', preferredReqId: '56047', ownReqId: '56070', client: 'BHARAT SOLUTIONS', region: 'APAC', profitCenter: 'CONNS' },
    { code: 'MEX', name: 'Mexico', workLocation: 'MXDF02', city: 'Mexico City', state: 'CDMX', currency: 'MXN', preferredReqId: '56022', ownReqId: '56071', client: 'AZTECA SERVICES', region: 'LATAM', profitCenter: 'DIDI' },
    { code: 'PAN', name: 'Panama', workLocation: 'PAPN01', city: 'Panama City', state: 'Panama', currency: 'USD', ownReqId: '56066', client: 'CANAL SUPPORT GROUP', region: 'LATAM', profitCenter: 'ASURIONPAN' },
    { code: 'PHL', name: 'Philippines', workLocation: 'PHDS01', city: 'Manila', state: 'Metro Manila', currency: 'PHP', preferredReqId: '56001', ownReqId: '56072', client: 'GLOBAL CONNECT', region: 'APAC', profitCenter: 'AMZNDAVAO' },
    { code: 'POL', name: 'Poland', workLocation: 'PLMZ01', city: 'Warsaw', state: 'Mazovia', currency: 'PLN', ownReqId: '56067', client: 'VISTULA OUTSOURCING', region: 'EMEA', profitCenter: 'OPERATIONS' },
    { code: 'TTO', name: 'Trinidad and Tobago', workLocation: 'TTSJ01', city: 'Barataria', state: 'San Juan-Laventille', currency: 'TTD', ownReqId: '56068', client: 'CARIBBEAN CARE', region: 'LATAM', profitCenter: 'AHSTTD' },
    { code: 'USA', name: 'United States', workLocation: 'USNC01', city: 'Charlotte', state: 'North Carolina', currency: 'USD', preferredReqId: '56048', ownReqId: '56073', client: 'SUMMIT WIRELESS', region: 'NA', profitCenter: 'ASURIONCHA' },
  ];

  const STAGE_DEFS: Array<{ suffix: string; status: string; subStatus: string; documentStatus: string }> = [
    { suffix: '01', status: 'Prescreening', subStatus: 'Apply / Prescreening', documentStatus: 'Pending (3)' },
    { suffix: '02', status: 'PreHire Validation', subStatus: 'PreHire validation', documentStatus: 'Pending (1)' },
    { suffix: '03', status: 'New Hire', subStatus: 'Hired', documentStatus: 'Completed' },
  ];

  const FIRST = ['Avery', 'Jordan', 'Riley', 'Morgan', 'Quinn', 'Skyler', 'Casey', 'Rowan', 'Sasha'];
  const LAST = ['Adler', 'Barros', 'Chen', 'Dubois', 'Okafor', 'Santos', 'Kowalski', 'Reyes', 'Singh'];

  const { RequisitionStorage } = await import('../storage.js');
  let reqsCreated = 0;
  let candsCreated = 0;

  // Matches the front-end Hourly/Agent typology eligibility: an Open,
  // non-confidential requisition whose category is not Exempt/Contingent Worker.
  const isEligibleAgentHourlyOpenReq = (req: any): boolean =>
    !!req &&
    req.status === 'Open' &&
    req.isConfidential !== true &&
    !['Exempt', 'Contingent Worker'].includes(req.requisitionCategory ?? '');

  // Creates a dedicated Open Agent/Hourly requisition for a country if it does
  // not already exist. Returns true if a row was inserted.
  const ensureOwnReq = async (c: CountryDef): Promise<boolean> => {
    const existing = await RequisitionStorage.getByRequisitionId(c.ownReqId);
    if (existing) return false;
    await db.insert(requisitionsTable).values({
      id: `req-seed-ahc-${c.ownReqId}`,
      requisitionId: c.ownReqId,
      client: c.client,
      jobTitle: 'Agent',
      hiringManager: 'maria.rodriguez',
      requisitionOwner: 'maria.rodriguez',
      location: c.city,
      numberOfOpenings: '5',
      candidates: '0',
      hired: '0',
      posting: 'Published',
      postingStatus: 'Internally Posted',
      status: 'Open',
      requisitionType: 'New Position',
      employeeClass: 'Employee',
      legalEntity: '',
      vertical: 'VT09',
      profitCenter: c.profitCenter,
      functionalArea: 'Operations',
      workShift: 'Day Shift',
      targetHireDate: '2026-08-15',
      targetedSalary: '',
      primaryRecruiter: 'maria.rodriguez',
      department: 'Operations',
      region: c.region,
      workLocation: c.workLocation,
      employmentType: 'Employee',
      currency: c.currency,
      createdBy: 'seed:agent_hourly_country_examples',
      createdDate: '2026-06-01',
      requisitionCategory: 'Agent/Hourly',
      isConfidential: false,
      priority: 'Medium',
      jobPostingHeader: `Agent - ${c.city}, ${c.name}`,
      jobPostingCity: c.city,
      jobPostingState: c.state,
      jobPostingCountry: c.name,
      jobPostingType: 'Internal',
    });
    return true;
  };

  for (let ci = 0; ci < COUNTRY_DEFS.length; ci++) {
    const c = COUNTRY_DEFS[ci];

    // Per-country isolation: a failure for one country (e.g. a missing FK target)
    // must not abort the remaining countries, so the "all iQor countries" goal
    // still holds for everything that can be seeded.
    try {
      // Resolve the requisition these candidates attach to. Prefer a pre-existing
      // seeded Open Agent/Hourly req; otherwise (or if it's ineligible/missing)
      // create+use this seed's own dedicated req so the FK target always exists.
      let chosenReqId = c.ownReqId;
      if (c.preferredReqId) {
        const preferred = await RequisitionStorage.getByRequisitionId(c.preferredReqId);
        if (isEligibleAgentHourlyOpenReq(preferred)) {
          chosenReqId = c.preferredReqId;
        }
      }
      if (chosenReqId === c.ownReqId) {
        if (await ensureOwnReq(c)) reqsCreated++;
      }

      for (const def of STAGE_DEFS) {
        const candidateId = `CAND-AHC-${c.code}-${def.suffix}`;
        const existing = await db
          .select({ id: candidatesTable.id })
          .from(candidatesTable)
          .where(eq(candidatesTable.candidateId, candidateId))
          .limit(1);
        if (existing.length > 0) continue;

        const nameIdx = ci % FIRST.length;
        const stageIdx = Number(def.suffix) - 1;
        const firstName = FIRST[(nameIdx + stageIdx) % FIRST.length] ?? 'Casey';
        const lastName = LAST[(nameIdx + stageIdx) % LAST.length] ?? 'Quinn';

        await db.insert(candidatesTable).values({
          id: crypto.randomUUID(),
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${c.code.toLowerCase()}${def.suffix}@example.com`,
          phone: `+1-555-${chosenReqId.slice(-3)}-${def.suffix}${ci}`,
          fullName: `${firstName} ${lastName}`,
          candidateId,
          requisitionId: chosenReqId,
          applicationId: `${chosenReqId}${def.suffix}`,
          applicationDate: new Date().toISOString().split('T')[0],
        requisitionOwner: 'maria.rodriguez',
        hiringManager: 'maria.rodriguez',
        client: c.client,
        workLocation: c.workLocation,
        targetHireDate: '2026-08-15',
        status: def.status,
        subStatus: def.subStatus,
        documentStatus: def.documentStatus,
        firstName,
        lastName,
        preferredName: firstName,
        currentJobTitle: 'Agent',
        currentCompany: 'Concentrix',
        yearsOfExperience: '1-2 years',
        noticePeriod: '15 days',
        positionApplied: 'Agent',
        functionalArea: 'Operations',
        geoRegion: c.code,
        countryOfResidence: c.code,
        gender: stageIdx % 2 === 0 ? 'Female' : 'Male',
        maritalStatus: 'Single',
        primaryLanguage: 'English',
        countryOfBirth: c.name,
        city: c.city,
        state: c.state,
        skills: ['Customer Service', 'Communication'],
        emergencyContacts: [
          {
            name: `Emergency ${firstName}`,
            relationship: 'Parent',
            phone: '+1-555-000-0000',
            email: '',
          },
        ],
        source: 'Indeed',
        recruiter: 'maria.rodriguez',
        priority: 'Medium',
      });
        candsCreated++;
      }
    } catch (err) {
      console.warn(
        `Agent/Hourly country examples: skipped ${c.code} due to error:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  if (reqsCreated > 0 || candsCreated > 0) {
    console.log(
      `Agent/Hourly country examples: ${candsCreated} candidate(s) across ${COUNTRY_DEFS.length} countries (${reqsCreated} new requisition(s) created).`,
    );
  }
}

/**
 * Ensures the Talent Pipeline lifecycle stepper has at least one example
 * candidate for EVERY stage in BOTH typology flows. Two stages were previously
 * empty at the typology level, so their stepper cards always rendered 0:
 *   - "Rejected / Withdraw" — had no candidates in any typology.
 *   - "PreHire Validation"  — had no Salaried (Exempt/Confidential) examples
 *                             (Agent/Hourly already had them).
 * Idempotent: only inserts CAND-GAP-* rows that don't already exist; never
 * mutates other candidates. Targets Open requisitions so the candidates appear
 * in the typology stepper (which filters to Open reqs).
 */
async function seedPipelineGapExamples(): Promise<void> {
  const GAP_DEFS: Array<{
    reqId: string;
    suffix: string;
    status: string;
    subStatus: string;
    documentStatus: string;
  }> = [
    // Agent/Hourly (offer-docs flow) — Rejected / Withdraw examples.
    { reqId: '56019', suffix: '91', status: 'Rejected / Withdraw', subStatus: 'Candidate withdrawn', documentStatus: 'Pending (1)' },
    { reqId: '56026', suffix: '92', status: 'Rejected / Withdraw', subStatus: 'Candidate Rejected / Dispositioned', documentStatus: 'Pending (1)' },
    // Salaried Exempt (interview flow) — PreHire Validation + Rejected / Withdraw.
    { reqId: '56003', suffix: '91', status: 'PreHire Validation', subStatus: 'PreHire validation', documentStatus: 'Pending (1)' },
    { reqId: '56006', suffix: '92', status: 'PreHire Validation', subStatus: 'Validation started', documentStatus: 'Pending (1)' },
    { reqId: '56003', suffix: '93', status: 'Rejected / Withdraw', subStatus: 'Candidate withdrawn', documentStatus: 'Pending (1)' },
    { reqId: '56006', suffix: '94', status: 'Rejected / Withdraw', subStatus: 'Candidate Rejected / Dispositioned', documentStatus: 'Pending (1)' },
  ];

  const FIRST = ['Harper', 'Rowan', 'Sawyer', 'Emerson', 'Reese', 'Tatum'];
  const LAST = ['Navarro', 'Ocampo', 'Pascual', 'Quintos', 'Reyes', 'Santos'];

  const { RequisitionStorage } = await import('../storage.js');
  let createdTotal = 0;
  for (let i = 0; i < GAP_DEFS.length; i++) {
    const def = GAP_DEFS[i];
    const req = await RequisitionStorage.getByRequisitionId(def.reqId);
    if (!req) {
      console.log(`Pipeline gap examples: requisition ${def.reqId} not found, skipping.`);
      continue;
    }

    const candidateId = `CAND-GAP-${def.reqId}-${def.suffix}`;
    const existing = await db
      .select({ id: candidatesTable.id })
      .from(candidatesTable)
      .where(eq(candidatesTable.candidateId, candidateId))
      .limit(1);
    if (existing.length > 0) continue;

    const firstName = FIRST[i % FIRST.length] ?? 'Casey';
    const lastName = LAST[i % LAST.length] ?? 'Quinn';

    await db.insert(candidatesTable).values({
      id: crypto.randomUUID(),
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${def.reqId}.${def.suffix}@example.com`,
      phone: `+63-917-555-${def.reqId.slice(-3)}${def.suffix}`,
      fullName: `${firstName} ${lastName}`,
      candidateId,
      requisitionId: def.reqId,
      applicationId: `${def.reqId}${def.suffix}`,
      applicationDate: new Date().toISOString().split('T')[0],
      requisitionOwner: req.requisitionOwner ?? 'Unassigned',
      hiringManager: req.hiringManager ?? 'Unassigned',
      client: req.client ?? 'Client',
      workLocation: req.location ?? 'Unspecified',
      targetHireDate: req.targetHireDate ?? '2025-07-15',
      status: def.status,
      subStatus: def.subStatus,
      documentStatus: def.documentStatus,
      firstName,
      lastName,
      preferredName: firstName,
      currentJobTitle: req.jobTitle ?? 'Specialist',
      currentCompany: 'Concentrix',
      yearsOfExperience: '3-5 years',
      currentSalary: '₱45,000/mo',
      expectedSalary: '₱55,000/mo',
      noticePeriod: '30 days',
      positionApplied: req.jobTitle ?? 'Specialist',
      functionalArea: req.functionalArea ?? 'Operations',
      geoRegion: 'PHL',
      gender: i % 2 === 0 ? 'Female' : 'Male',
      maritalStatus: 'Single',
      primaryLanguage: 'English',
      countryOfBirth: 'Philippines',
      nationality: 'Filipino',
      city: 'Manila',
      state: 'Metro Manila',
      postalCode: `1000${def.suffix}`,
      skills: ['Customer Service', 'Communication'],
      emergencyContacts: [
        {
          name: `Emergency ${firstName}`,
          relationship: 'Parent',
          phone: '+63-917-000-0000',
          email: '',
        },
      ],
      source: 'Indeed',
      recruiter: req.primaryRecruiter ?? req.requisitionOwner ?? 'Recruiter',
      priority: 'Medium',
    });
    createdTotal++;
  }

  if (createdTotal > 0) {
    console.log(
      `Pipeline gap candidate examples inserted: ${createdTotal} candidates ` +
        `(Rejected / Withdraw + Salaried PreHire Validation coverage).`,
    );
  }
}

/**
 * Idempotent additive seeder that gives a couple of main-loop candidates
 * additional applications on OTHER seeded requisitions, so the Candidate
 * detail header's multi-application indicator is demonstrable out of the box.
 *
 * Person identity is the shared email: each extra application is a new
 * candidate row with the same email/name as the base candidate but a
 * different requisition. Rows use a dedicated CAND-MA-<reqId>-<NN> prefix so
 * they never collide with the main CAND-001..CAND-100 sequence, and
 * digits-only applicationIds per the existing convention.
 *
 * FK self-containment: target requisitions are looked up first and any
 * missing base candidate or requisition is skipped (never created here),
 * reusing only earlier-seeded reqs. Statuses are valid first-stage values in
 * both typology flows ("Prescreening"), so pipeline stepper invariants hold.
 */
async function seedMultiApplicationExamples(): Promise<void> {
  type ExtraApp = {
    baseCandidateId: string; // main-loop row that defines the person
    reqId: string;           // earlier-seeded requisition to apply to
    suffix: string;
    applicationId: string;   // digits-only
    applicationDate: string;
  };
  const EXTRA_APPS: ExtraApp[] = [
    // Ryan Dela Rosa (CAND-004 on 56001) — two more applications.
    { baseCandidateId: 'CAND-004', reqId: '56003', suffix: '01', applicationId: '2025801', applicationDate: '2025-02-18' },
    { baseCandidateId: 'CAND-004', reqId: '56004', suffix: '01', applicationId: '2025802', applicationDate: '2025-03-05' },
    // Jasmine Lim (CAND-005 on 56001) — one more application.
    { baseCandidateId: 'CAND-005', reqId: '56007', suffix: '01', applicationId: '2025803', applicationDate: '2025-02-22' },
  ];

  const { RequisitionStorage, CandidateStorage } = await import('../storage.js');
  let created = 0;
  for (const app of EXTRA_APPS) {
    try {
      const candidateId = `CAND-MA-${app.reqId}-${app.suffix}`;
      const existing = await db
        .select({ id: candidatesTable.id })
        .from(candidatesTable)
        .where(eq(candidatesTable.candidateId, candidateId))
        .limit(1);
      if (existing.length > 0) continue;

      const base = await CandidateStorage.getByCandidateId(app.baseCandidateId);
      if (!base) {
        console.log(`Multi-application examples: base candidate ${app.baseCandidateId} not found, skipping.`);
        continue;
      }
      const req = await RequisitionStorage.getByRequisitionId(app.reqId);
      if (!req) {
        console.log(`Multi-application examples: requisition ${app.reqId} not found, skipping.`);
        continue;
      }

      await db.insert(candidatesTable).values({
        id: crypto.randomUUID(),
        email: base.email,
        phone: base.phone,
        fullName: base.fullName,
        candidateId,
        requisitionId: app.reqId,
        applicationId: app.applicationId,
        applicationDate: app.applicationDate,
        requisitionOwner: req.requisitionOwner ?? 'Unassigned',
        hiringManager: req.hiringManager ?? 'Unassigned',
        client: req.client ?? 'Client',
        workLocation: req.location ?? base.workLocation,
        targetHireDate: req.targetHireDate ?? base.targetHireDate,
        // First stage in BOTH typology flows, so stepper invariants hold.
        status: 'Prescreening',
        subStatus: 'Apply / Prescreening',
        documentStatus: 'Pending (2)',
        firstName: base.firstName,
        lastName: base.lastName,
        preferredName: base.preferredName,
        dateOfBirth: base.dateOfBirth,
        currentJobTitle: base.currentJobTitle,
        currentCompany: base.currentCompany,
        yearsOfExperience: base.yearsOfExperience,
        currentSalary: base.currentSalary,
        expectedSalary: base.expectedSalary,
        noticePeriod: base.noticePeriod,
        positionApplied: req.jobTitle ?? base.positionApplied,
        functionalArea: req.functionalArea ?? base.functionalArea,
        geoRegion: base.geoRegion,
        gender: base.gender,
        maritalStatus: base.maritalStatus,
        primaryLanguage: base.primaryLanguage,
        countryOfBirth: base.countryOfBirth,
        nationality: base.nationality,
        city: base.city,
        state: base.state,
        postalCode: base.postalCode,
        skills: base.skills,
        emergencyContacts: base.emergencyContacts,
        source: base.source,
        recruiter: req.primaryRecruiter ?? req.requisitionOwner ?? base.recruiter,
        priority: base.priority ?? 'Medium',
      });
      created++;
    } catch (err) {
      console.warn(
        `Multi-application examples: skipped ${app.baseCandidateId} -> ${app.reqId} due to error:`,
        err instanceof Error ? err.message : err,
      );
    }
  }
  if (created > 0) {
    console.log(`Multi-application examples inserted: ${created} extra application row(s).`);
  }
}

const TARGET_CANDIDATE_COUNT = 100;

export async function seedCandidates() {
  const SEED_RESET = process.env.SEED_RESET === "1";
  try {
    const candidateCount = await CandidateStorage.count();
    if (candidateCount >= TARGET_CANDIDATE_COUNT) {
      console.log(`Candidates already seeded (${candidateCount} exist)`);
      await applyContingentStatusExamples();
      await reconcileExemptOfferDocsStages();
      await seedExtraContingentExamples();
      await seedExtraAgentHourlyExamples();
      await seedAgentHourlyCountryExamples();
      await seedPipelineGapExamples();
      await seedMultiApplicationExamples();
      return;
    }
    if (candidateCount > 0) {
      if (!SEED_RESET) {
        console.log(
          `Incomplete candidate data (${candidateCount} < ${TARGET_CANDIDATE_COUNT}); ` +
            `keeping existing rows. Re-run with SEED_RESET=1 to wipe and reseed.`,
        );
        await applyContingentStatusExamples();
        await reconcileExemptOfferDocsStages();
        await seedExtraContingentExamples();
        await seedExtraAgentHourlyExamples();
        await seedAgentHourlyCountryExamples();
        await seedPipelineGapExamples();
        await seedMultiApplicationExamples();
        return;
      }
      console.log(
        `SEED_RESET=1: wiping ${candidateCount} candidates and dependent rows for reseed...`,
      );
      await db.delete(candidateOffersTable);
      await db.delete(candidateDocumentsTable);
      await db.delete(candidateCommunicationsTable);
      await db.delete(candidateTimelineTable);
      await db.delete(candidateTasksTable);
      await db.delete(candidatesTable);
    }

    console.log('Seeding candidate data...');

    const STAGES = [
      "Prescreening", "Preoffer Docs", "Verbal Offer", "Offer (Legal)",
      "PreOnboarding", "Background Check", "PreHire Validation", "Ready for Hire",
      "New Hire", "Rejected / Withdraw"
    ];
    const EXEMPT_STAGES = [
      "Prescreening", "Recruiter Interview", "Manager Interview", "Offer (Legal)",
      "PreOnboarding", "Background Check", "PreHire Validation", "Ready for Hire",
      "New Hire", "Rejected / Withdraw"
    ];
    // Default sub-status per bucket, aligned with the Talent Pipeline reference
    // table. Agent/Hourly uses the offer-docs lifecycle; Exempt uses the
    // interview lifecycle. Each value is the bucket's own default (first option
    // in the matching AGENT_SUBSTATUS_MAP / EXEMPT_SUBSTATUS_MAP entry) so the
    // table dropdowns render in-range without out-of-range warnings.
    const AGENT_SUB_STATUSES: Record<string, string> = {
      "Prescreening": "Apply / Prescreening",
      "Preoffer Docs": "Preoffer docs",
      "Verbal Offer": "Verbal offer",
      "Offer (Legal)": "Offer (Legal)",
      "PreOnboarding": "PreOnboarding",
      "Background Check": "Background check",
      "PreHire Validation": "PreHire validation",
      "Ready for Hire": "Ready for hire",
      "New Hire": "Hired",
      "Rejected / Withdraw": "Candidate withdrawn",
    };
    const EXEMPT_SUB_STATUSES: Record<string, string> = {
      "Prescreening": "Apply / Prescreening",
      "Recruiter Interview": "Recruiter interview",
      "Manager Interview": "Manager interview",
      "Offer (Legal)": "Offer (Legal)",
      "PreOnboarding": "PreOnboarding",
      "Background Check": "Pending submission",
      "PreHire Validation": "PreHire validation",
      "Ready for Hire": "Ready for hire",
      "New Hire": "Hire",
      "Rejected / Withdraw": "Candidate withdrawn",
    };
    const REQS = [
      { id: "56001", owner: "Grace Garay", mgr: "Sarah Wilson", client: "CREDIT ONE FINANCIAL", loc: "Davao", position: "Bilingual Customer Service Agent" },
      { id: "56002", owner: "Maria Rodriguez", mgr: "Robert Johnson", client: "CREDIT ONE FINANCIAL", loc: "Clark 01", position: "Bilingual Customer Service Agent" },
      { id: "56003", owner: "Grace Garay", mgr: "Michael Chen", client: "MEDIA TECH", loc: "Fairview", position: "Technical Support Specialist" },
      { id: "56004", owner: "Maria Rodriguez", mgr: "Lisa Thompson", client: "VERIZON", loc: "Davao", position: "Collections Agent" },
      { id: "56005", owner: "Grace Garay", mgr: "Amanda Foster", client: "T-MOBILE", loc: "Davao 02", position: "Customer Care Representative" },
      { id: "56006", owner: "Maria Rodriguez", mgr: "Carlos Ramirez", client: "MEDIA TECH", loc: "Plano 07", position: "Sales Representative" },
      { id: "56007", owner: "Grace Garay", mgr: "Patricia Nguyen", client: "SPRINT", loc: "Clark 01", position: "Quality Analyst" },
      { id: "56008", owner: "Maria Rodriguez", mgr: "Daniel Kim", client: "COMCAST", loc: "Fairview", position: "Workforce Management Analyst" },
      { id: "56009", owner: "Grace Garay", mgr: "Jennifer Park", client: "GOOGLE", loc: "Fairview", position: "Senior Program Manager" },
      { id: "56010", owner: "Maria Rodriguez", mgr: "David Chang", client: "META", loc: "Plano 07", position: "Director of Operations" },
      { id: "56011", owner: "Grace Garay", mgr: "Thomas Wright", client: "ACCENTURE", loc: "Fairview", position: "IT Project Contractor" },
      { id: "56012", owner: "Maria Rodriguez", mgr: "Rebecca Santos", client: "TASKUS", loc: "Davao 02", position: "Temp Data Entry Specialist" },
    ];
    const FIRST_NAMES = [
      "Emma","Paolo","Diana","Ryan","Jasmine","Benedict","Carlos","Ashley","Angela","Miguel",
      "Kristine","Jerome","Sofia","Kevin","Nicole","Patrick","Camille","Derek","Rachel","Vincent",
      "Grace","Nathan","Isabel","Francis","Monica","Albert","Trisha","Joel","Karen","Leo",
      "Anna","Bryan","Denise","Eric","Fiona","Gary","Hannah","Ivan","Julia","Keith",
      "Laura","Mario","Nina","Oscar","Paula","Quinn","Rosa","Sam","Teresa","Ulysses",
      "Vivian","Wayne","Xena","Yuri","Zara","Aiden","Bianca","Carl","Dina","Ethan"
    ];
    const LAST_NAMES = [
      "Reyes","Santos","Cruz","Dela Rosa","Lim","Tan","Martinez","Nguyen","Bautista","Fernandez",
      "Pascual","Villanueva","Garcia","Park","Rivera","Kim","Torres","Lee","Ramos","Choi",
      "Lopez","Wang","Flores","Diaz","Morales","Castro","Silva","Mendoza","Aquino","Romero",
      "Perez","Gonzalez","Hernandez","Ramirez","Alvarez","Ortega","Vargas","Dominguez","Aguilar","Valencia"
    ];
    const TITLES = ["Customer Service Rep","Collections Agent","Technical Support","QA Analyst","WFM Analyst","Sales Agent","Help Desk Agent","Data Entry Clerk","Team Lead","Trainer"];
    const COMPANIES = ["Accenture","Concentrix","Teleperformance","TaskUs","Alorica","TTEC","Sutherland","Convergys","Globe Telecom","Infosys"];
    const SOURCES = ["LinkedIn","Indeed","JobStreet","Referral","Company Website","Glassdoor"];
    const RECRUITERS = ["Grace Garay","Sarah Johnson","Mike Davis"];

    let candidatesCreated = 0;
    let offersCreated = 0;
    let candNum = 1;
    const now = Date.now();

    for (const req of REQS) {
      const isExemptReq = ['56003','56005','56006','56007','56008','56009','56010'].includes(req.id);
      const baseStages = isExemptReq ? EXEMPT_STAGES : STAGES;
      const stageCount = (req.id === "56011") ? 5
        : (req.id === "56012") ? 5
        : 9;
      const stagesToUse = baseStages.slice(0, stageCount);

      for (let si = 0; si < stagesToUse.length; si++) {
        const stage = stagesToUse[si];
        const fnIdx = (candNum - 1) % FIRST_NAMES.length;
        const lnIdx = (candNum - 1) % LAST_NAMES.length;
        const fn = FIRST_NAMES[fnIdx];
        const ln = LAST_NAMES[lnIdx];
        const candidateId = `CAND-${String(candNum).padStart(3, '0')}`;
        const id = crypto.randomUUID();
        const isUS = req.loc.includes("Plano") || req.loc.includes("San Antonio");

        const candidate = {
          id,
          email: `${fn.toLowerCase()}.${ln.toLowerCase().replace(/ /g,'')}@example.com`,
          phone: `+63-9${20 + (candNum % 10)}-${String(100 + candNum).slice(-3)}-${String(1000 + candNum * 7).slice(-4)}`,
          fullName: `${fn} ${ln}`,
          candidateId,
          requisitionId: req.id,
          applicationId: `2025${String(500 + candNum)}`,
          applicationDate: `2025-0${1 + (si % 3)}-${String(10 + (candNum % 18)).padStart(2, '0')}`,
          requisitionOwner: req.owner,
          hiringManager: req.mgr,
          client: req.client,
          workLocation: req.loc,
          targetHireDate: "2025-06-01",
          status: stage,
          subStatus: (isExemptReq ? EXEMPT_SUB_STATUSES[stage] : AGENT_SUB_STATUSES[stage]) || stage,
          documentStatus: ["Prescreening","Preoffer Docs","Offer (Legal)"].includes(stage) ? `Pending (${si + 2})` : "Completed",
          createdAt: new Date(),
          updatedAt: new Date(),
          firstName: fn,
          lastName: ln,
          preferredName: fn.slice(0, 3),
          dateOfBirth: `${String((si + 1) % 12 + 1).padStart(2, '0')}/${String((candNum % 28) + 1).padStart(2, '0')}/${1988 + (candNum % 12)}`,
          nationalId: `${1000 + candNum}-${2000 + candNum}-${3000 + candNum}`,
          currentJobTitle: TITLES[candNum % TITLES.length],
          currentCompany: COMPANIES[candNum % COMPANIES.length],
          yearsOfExperience: ["1-2 years","3-5 years","5+ years"][candNum % 3],
          currentSalary: isUS ? `$${40 + (candNum % 30)},000/yr` : `₱${18 + (candNum % 20)},000/mo`,
          expectedSalary: isUS ? `$${50 + (candNum % 30)},000/yr` : `₱${22 + (candNum % 20)},000/mo`,
          noticePeriod: ["Immediate","15 days","30 days"][candNum % 3],
          positionApplied: req.position,
          functionalArea: "Operations",
          geoRegion: isUS ? "USA" : "PHL",
          gender: candNum % 2 === 0 ? "Female" : "Male",
          maritalStatus: candNum % 3 === 0 ? "Married" : "Single",
          primaryLanguage: "English",
          countryOfBirth: isUS ? "United States" : "Philippines",
          nationality: isUS ? "American" : "Filipino",
          city: isUS ? "San Antonio" : (req.loc.includes("Davao") ? "Davao City" : (req.loc.includes("Clark") ? "Angeles City" : "Taguig")),
          state: isUS ? "Texas" : (req.loc.includes("Davao") ? "Davao del Sur" : (req.loc.includes("Clark") ? "Pampanga" : "Metro Manila")),
          postalCode: String(1000 + candNum),
          skills: ["Customer Service","Communication","Problem Solving"],
          emergencyContacts: [{ name: `Emergency ${fn}`, relationship: "Parent", phone: `+63-900-${1000+candNum}`, email: "" }],
          source: SOURCES[candNum % SOURCES.length],
          recruiter: RECRUITERS[candNum % RECRUITERS.length],
          priority: "Medium",
        };

        await CandidateStorage.create(candidate);
        candidatesCreated++;

        if (stage === 'Verbal Offer') {
          await CandidateOfferStorage.create({
            id: crypto.randomUUID(),
            candidateId: id,
            offerType: 'Verbal',
            jobTitle: req.position,
            salary: isUS ? '$75,000' : '₱25,000/mo',
            templateId: 'verbal-offer-template',
            recruiter: req.owner,
            fileName: `Verbal_Offer_${candidateId}.pdf`,
            filePath: `/offers/verbal_${id}.pdf`,
            status: 'sent',
            sentDate: new Date(now),
            createdAt: new Date(now),
            metadata: { generatedBy: 'seed' },
          });
          offersCreated++;
        } else if (['Offer (Legal)', 'Background Check', 'PreHire Validation', 'Ready for Hire', 'New Hire'].includes(stage)) {
          const verbalSentDate = new Date(now - 14 * 24 * 60 * 60 * 1000);
          const verbalAcceptedDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
          const legalSentDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
          const legalAcceptedDate = new Date(now - 3 * 24 * 60 * 60 * 1000);

          await CandidateOfferStorage.create({
            id: crypto.randomUUID(),
            candidateId: id,
            offerType: 'Verbal',
            jobTitle: req.position,
            salary: isUS ? '$75,000' : '₱25,000/mo',
            templateId: 'verbal-offer-template',
            recruiter: req.owner,
            fileName: `Verbal_Offer_${candidateId}.pdf`,
            filePath: `/offers/verbal_${id}.pdf`,
            status: 'accepted',
            sentDate: verbalSentDate,
            acceptedDate: verbalAcceptedDate,
            createdAt: verbalSentDate,
            metadata: { generatedBy: 'seed' },
          });
          offersCreated++;

          await CandidateOfferStorage.create({
            id: crypto.randomUUID(),
            candidateId: id,
            offerType: 'Legal',
            jobTitle: req.position,
            salary: isUS ? '$75,000' : '₱25,000/mo',
            templateId: 'legal-offer-template',
            recruiter: req.owner,
            fileName: `Legal_Offer_${candidateId}.pdf`,
            filePath: `/offers/legal_${id}.pdf`,
            status: stage === 'Offer (Legal)' ? 'sent' : 'accepted',
            sentDate: legalSentDate,
            acceptedDate: stage !== 'Offer (Legal)' ? legalAcceptedDate : null,
            createdAt: legalSentDate,
            metadata: { generatedBy: 'seed' },
          });
          offersCreated++;
        }

        candNum++;
      }
    }

    console.log(`Candidates seeded: ${candidatesCreated} candidates, ${offersCreated} offers`);
    await applyContingentStatusExamples();
    await seedExtraContingentExamples();
    await seedExtraAgentHourlyExamples();
    await seedAgentHourlyCountryExamples();
    await seedPipelineGapExamples();
    await seedMultiApplicationExamples();
  } catch (error) {
    console.error('Error seeding candidates:', error);
  }
}
