import { CandidateStorage, RequisitionStorage, db } from '../storage.js';
import { candidates as candidatesTable } from '@workspace/db/schema';
import type { NewCandidateDB, RequisitionDB } from '@workspace/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import crypto from 'crypto';

const CONF_REQ_IDS = ['56009', '56010', '56016'] as const;

type StageDef = {
  stage: string;
  subStatus: string;
  daysInStage: number;
  documentStatus: string;
};

type NameDef = { first: string; last: string };

const STAGES_BY_REQ: Record<string, StageDef[]> = {
  '56009': [
    { stage: 'Prescreening', subStatus: 'Pending review', daysInStage: 2, documentStatus: 'Pending (3)' },
    { stage: 'Recruiter Interview', subStatus: 'Interview scheduled', daysInStage: 5, documentStatus: 'Pending (2)' },
    { stage: 'Manager Interview', subStatus: 'Interview scheduled', daysInStage: 8, documentStatus: 'Pending (2)' },
    { stage: 'Offer (Legal)', subStatus: 'Offer pending', daysInStage: 4, documentStatus: 'Completed' },
    { stage: 'Ready for Hire', subStatus: 'Cleared for hire', daysInStage: 1, documentStatus: 'Completed' },
  ],
  '56010': [
    { stage: 'Prescreening', subStatus: 'Application received', daysInStage: 1, documentStatus: 'Pending (4)' },
    { stage: 'Prescreening', subStatus: 'Pending review', daysInStage: 3, documentStatus: 'Pending (3)' },
    { stage: 'Recruiter Interview', subStatus: 'Interview scheduled', daysInStage: 6, documentStatus: 'Pending (2)' },
    { stage: 'Manager Interview', subStatus: 'Interview scheduled', daysInStage: 10, documentStatus: 'Pending (2)' },
    { stage: 'Offer (Legal)', subStatus: 'Offer pending', daysInStage: 3, documentStatus: 'Completed' },
    { stage: 'Ready for Hire', subStatus: 'Cleared for hire', daysInStage: 2, documentStatus: 'Completed' },
  ],
  '56016': [
    { stage: 'Prescreening', subStatus: 'Pending review', daysInStage: 4, documentStatus: 'Pending (3)' },
    { stage: 'Recruiter Interview', subStatus: 'Interview scheduled', daysInStage: 7, documentStatus: 'Pending (2)' },
    { stage: 'Manager Interview', subStatus: 'Interview scheduled', daysInStage: 12, documentStatus: 'Pending (2)' },
    { stage: 'Offer (Legal)', subStatus: 'Offer pending', daysInStage: 5, documentStatus: 'Completed' },
    { stage: 'Ready for Hire', subStatus: 'Cleared for hire', daysInStage: 1, documentStatus: 'Completed' },
  ],
};

const NAMES_BY_REQ: Record<string, NameDef[]> = {
  '56009': [
    { first: 'Alexandra', last: 'Whitfield' },
    { first: 'Marcus', last: 'Sterling' },
    { first: 'Priya', last: 'Krishnan' },
    { first: 'Daniel', last: 'Ashworth' },
    { first: 'Sophia', last: 'Bellweather' },
  ],
  '56010': [
    { first: 'Jonathan', last: 'Kensington' },
    { first: 'Olivia', last: 'Hartwell' },
    { first: 'Rajiv', last: 'Mehta' },
    { first: 'Catherine', last: 'Holloway' },
    { first: 'Brandon', last: 'McAllister' },
    { first: 'Vanessa', last: 'Caldwell' },
  ],
  '56016': [
    { first: 'Elena', last: 'Petrov' },
    { first: 'Nathaniel', last: 'Brooks' },
    { first: 'Isabella', last: 'Romano' },
    { first: 'Trevor', last: 'Linwood' },
    { first: 'Camille', last: 'Devereaux' },
  ],
};

function daysAgoDateString(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

function buildCandidate(args: {
  reqId: string;
  req: RequisitionDB;
  index: number;
  stage: StageDef;
  name: NameDef;
  candSeq: number;
}): NewCandidateDB {
  const { reqId, req, index, stage, name, candSeq } = args;
  const isUS =
    (req.location ?? '').includes('Plano') || (req.location ?? '').includes('San Antonio');
  const position = req.jobTitle || 'Confidential Position';
  const id = crypto.randomUUID();
  const candidateId = `CONF-${reqId}-${String(index + 1).padStart(2, '0')}`;
  const phoneTail = `${String(100 + candSeq).slice(-3)}-${String(1000 + candSeq * 13).slice(-4)}`;

  return {
    id,
    email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@confidential.example.com`,
    phone: isUS ? `+1-512-${phoneTail}` : `+63-917-${phoneTail}`,
    fullName: `${name.first} ${name.last}`,
    candidateId,
    requisitionId: reqId,
    applicationId: `${reqId}${String(index + 1).padStart(2, '0')}`,
    applicationDate: daysAgoDateString(stage.daysInStage + 1),
    requisitionOwner: req.requisitionOwner ?? 'Unassigned',
    hiringManager: req.hiringManager ?? 'Unassigned',
    client: req.client ?? 'Confidential Client',
    workLocation: req.location ?? 'Unspecified',
    targetHireDate: req.targetHireDate ?? '2025-06-01',
    status: stage.stage,
    subStatus: stage.subStatus,
    documentStatus: stage.documentStatus,
    firstName: name.first,
    lastName: name.last,
    preferredName: name.first,
    currentJobTitle: position,
    currentCompany: ['Accenture', 'Google', 'Microsoft', 'Amazon', 'IBM', 'Oracle'][candSeq % 6],
    yearsOfExperience: ['5+ years', '7+ years', '10+ years'][candSeq % 3],
    currentSalary: isUS ? `$${90 + (candSeq % 30)},000/yr` : `₱${120 + (candSeq % 40)},000/mo`,
    expectedSalary: isUS ? `$${110 + (candSeq % 30)},000/yr` : `₱${150 + (candSeq % 40)},000/mo`,
    noticePeriod: ['30 days', '60 days', '90 days'][candSeq % 3],
    positionApplied: position,
    functionalArea: req.functionalArea ?? 'Operations',
    geoRegion: isUS ? 'USA' : 'PHL',
    gender: candSeq % 2 === 0 ? 'Female' : 'Male',
    maritalStatus: candSeq % 3 === 0 ? 'Married' : 'Single',
    primaryLanguage: 'English',
    countryOfBirth: isUS ? 'United States' : 'Philippines',
    nationality: isUS ? 'American' : 'Filipino',
    city: isUS ? 'Plano' : 'Taguig',
    state: isUS ? 'Texas' : 'Metro Manila',
    postalCode: String(75000 + candSeq),
    skills: ['Leadership', 'Strategy', 'Operations', 'Communication'],
    emergencyContacts: [
      {
        name: `Emergency ${name.first}`,
        relationship: 'Spouse',
        phone: isUS
          ? `+1-512-555-${String(1000 + candSeq).slice(-4)}`
          : `+63-917-555-${String(1000 + candSeq).slice(-4)}`,
        email: '',
      },
    ],
    source: 'Executive Search',
    recruiter: req.primaryRecruiter ?? req.requisitionOwner ?? 'Executive Search',
    priority: 'High',
    candidateType: 'confidential',
    isConfidential: true,
  };
}

/**
 * Idempotent status overrides for the confidential Candidates List so it
 * surfaces one example of each chip combination the UI maps:
 *   - Profile Created / Pending PreHire Validation (default bucket)
 *   - PreHire Validation Completed / PreHire Validation Completed
 *   - Hired / Hired
 *
 * Every Confidential req (56009, 56010, 56016) gets all three so the demo
 * can showcase the full chip set. These overrides target confidential
 * candidates only; the Tracker's "Hired" column reads from contingent
 * 'New Hire'-stage rows in seedCandidates.ts and is unaffected here.
 */
async function applyConfidentialStatusExamples(): Promise<void> {
  type Override = { candidateId: string; status: string; subStatus: string };
  const overrides: Override[] = [
    // 56009 (5 stages: indices 0..4). Index 3 = Offer (Legal), index 4 = Ready for Hire.
    { candidateId: 'CONF-56009-04', status: 'PreHire Validation Completed', subStatus: 'PreHire Validation Completed' },
    { candidateId: 'CONF-56009-05', status: 'Hired', subStatus: 'Hired' },
    // 56010 (6 stages: indices 0..5). Index 4 = Offer (Legal), index 5 = Ready for Hire.
    { candidateId: 'CONF-56010-05', status: 'PreHire Validation Completed', subStatus: 'PreHire Validation Completed' },
    { candidateId: 'CONF-56010-06', status: 'Hired', subStatus: 'Hired' },
    // 56016 (5 stages: indices 0..4). Index 3 = Offer (Legal), index 4 = Ready for Hire.
    { candidateId: 'CONF-56016-04', status: 'PreHire Validation Completed', subStatus: 'PreHire Validation Completed' },
    { candidateId: 'CONF-56016-05', status: 'Hired', subStatus: 'Hired' },
  ];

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
      `Confidential candidate status examples applied: ${updated}/${overrides.length} candidates updated.`,
    );
  }
}

export async function seedConfidentialCandidates(): Promise<void> {
  const SEED_RESET = process.env.SEED_RESET === '1';
  try {
    let totalCreated = 0;
    let candSeq = 1;

    for (const reqId of CONF_REQ_IDS) {
      const req = await RequisitionStorage.getByRequisitionId(reqId);
      if (!req) {
        console.log(`Confidential candidates seed: requisition ${reqId} not found, skipping.`);
        continue;
      }

      const stages = STAGES_BY_REQ[reqId];
      const names = NAMES_BY_REQ[reqId];
      const targetCount = stages.length;

      const existing = await db
        .select()
        .from(candidatesTable)
        .where(
          and(
            eq(candidatesTable.requisitionId, reqId),
            isNull(candidatesTable.deletedAt),
          ),
        );
      const existingConf = existing.filter(
        (c) => c.isConfidential === true || c.candidateType === 'confidential',
      );

      if (SEED_RESET && existingConf.length > 0) {
        console.log(
          `SEED_RESET=1: wiping ${existingConf.length} confidential candidates for req ${reqId}...`,
        );
        for (const row of existingConf) {
          await CandidateStorage.forceDelete(row.id);
        }
        existingConf.length = 0;
      }

      if (existingConf.length >= targetCount) {
        console.log(
          `Confidential candidates seed: req ${reqId} already has ${existingConf.length} confidential candidates.`,
        );
        candSeq += stages.length;
        continue;
      }

      let createdForReq = 0;
      for (let i = 0; i < stages.length; i++) {
        const candidateId = `CONF-${reqId}-${String(i + 1).padStart(2, '0')}`;
        const already = await CandidateStorage.getByCandidateId(candidateId);
        if (already) {
          candSeq++;
          continue;
        }
        const candidate = buildCandidate({
          reqId,
          req,
          index: i,
          stage: stages[i],
          name: names[i % names.length],
          candSeq,
        });
        await CandidateStorage.create(candidate);
        createdForReq++;
        totalCreated++;
        candSeq++;
      }

      if (createdForReq > 0) {
        console.log(
          `Confidential candidates seed: inserted ${createdForReq} candidates for req ${reqId} ` +
            `(now ${existingConf.length + createdForReq}/${targetCount}).`,
        );
      }
    }

    if (totalCreated > 0) {
      console.log(
        `Confidential candidates seeded: ${totalCreated} candidates across ${CONF_REQ_IDS.length} requisitions.`,
      );
    }

    await applyConfidentialStatusExamples();
  } catch (error) {
    console.error('Error seeding confidential candidates:', error);
  }
}
