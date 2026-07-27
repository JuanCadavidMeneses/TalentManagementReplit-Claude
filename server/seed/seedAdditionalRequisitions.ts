import { db } from '../storage.js';
import { requisitions as requisitionsTable } from '@workspace/db/schema';
import { sql } from 'drizzle-orm';
import { normalizeRequisitionFields } from './utils/requisitionFieldMappings.js';

/**
 * Seeds 21 additional requisitions that exercise the non-default
 * `postingStatus` values:
 *
 *   - 10 with "Externally Posted"  (requisitionIds 56019-56028)
 *   -  8 with "Internally Posted"  (requisitionIds 56029-56036)
 *   -  3 with "Externally Posted"  (requisitionIds 56037-56039) — formerly
 *      "Both Posted"; "Both" was retired so these now seed as Externally
 *      Posted to keep the row count stable without orphan values.
 *
 * Idempotent: uses ON CONFLICT (requisition_id) DO NOTHING. Re-running this
 * seed will not duplicate rows or overwrite UI edits to existing requisitions.
 *
 * The `seedRequisitions.ts` baseline (56001-56018) is left untouched.
 */

type PostingStatus = 'Externally Posted' | 'Internally Posted';

interface RequisitionSpec {
  requisitionId: string;
  postingStatus: PostingStatus;
  jobTitle: string;
  client: string;
  hiringManager: string;
  requisitionOwner: string;
  primaryRecruiter: string;
  location: string;
  jobPostingCity: string;
  jobPostingState: string;
  jobPostingCountry: string;
  numberOfOpenings: string;
  vertical: string;
  legalEntity: string;
  workShift: string;
  employeeClass: string;
  minSalary: number;
  midSalary: number;
  maxSalary: number;
  workInOffice: 'Yes' | 'No';
  isHybrid: 'Yes' | 'No';
}

const SPECS: RequisitionSpec[] = [
  // ===== 10 Externally Posted =====
  { requisitionId: '56019', postingStatus: 'Externally Posted', jobTitle: 'Customer Service Representative', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Sarah Wilson', requisitionOwner: 'Grace Garay', primaryRecruiter: 'Grace Garay', location: 'Davao', jobPostingCity: 'Davao', jobPostingState: 'Davao Region', jobPostingCountry: 'Philippines', numberOfOpenings: '8', vertical: 'Customer Service', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 38000, midSalary: 42000, maxSalary: 46000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56020', postingStatus: 'Externally Posted', jobTitle: 'Senior Agent', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'David Chen', requisitionOwner: 'Maria Rodriguez', primaryRecruiter: 'Maria Rodriguez', location: 'Manila', jobPostingCity: 'Manila', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '4', vertical: 'Technical Support', legalEntity: 'Global Services LLC', workShift: 'Overnight Shift', employeeClass: 'Employee', minSalary: 55000, midSalary: 62000, maxSalary: 70000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56021', postingStatus: 'Externally Posted', jobTitle: 'Agent', client: 'PINNACLE INSURANCE', hiringManager: 'Jennifer Martinez', requisitionOwner: 'Robert Kim', primaryRecruiter: 'Robert Kim', location: 'Bogota', jobPostingCity: 'Bogota', jobPostingState: 'Bogota D.C.', jobPostingCountry: 'Colombia', numberOfOpenings: '6', vertical: 'Sales', legalEntity: 'Pinnacle Holdings', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 42000, midSalary: 48000, maxSalary: 55000, workInOffice: 'No', isHybrid: 'Yes' },
  { requisitionId: '56022', postingStatus: 'Externally Posted', jobTitle: 'Agent', client: 'NEXUS HEALTHCARE', hiringManager: 'Amanda Foster', requisitionOwner: 'Carlos Mendez', primaryRecruiter: 'Carlos Mendez', location: 'Mexico City', jobPostingCity: 'Mexico City', jobPostingState: 'Distrito Federal', jobPostingCountry: 'Mexico', numberOfOpenings: '10', vertical: 'Healthcare', legalEntity: 'Nexus Operations', workShift: 'Evening Shift', employeeClass: 'Employee', minSalary: 35000, midSalary: 40000, maxSalary: 45000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56023', postingStatus: 'Externally Posted', jobTitle: 'Quality Assurance Analyst', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Michael Brown', requisitionOwner: 'Lisa Chen', primaryRecruiter: 'Lisa Chen', location: 'Clark 01', jobPostingCity: 'Clark', jobPostingState: 'Pampanga', jobPostingCountry: 'Philippines', numberOfOpenings: '3', vertical: 'Quality Assurance', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 48000, midSalary: 54000, maxSalary: 60000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56024', postingStatus: 'Externally Posted', jobTitle: 'Operations Team Lead', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'Patricia Wong', requisitionOwner: 'James Park', primaryRecruiter: 'James Park', location: 'BGC Taguig', jobPostingCity: 'Taguig', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '2', vertical: 'Operations', legalEntity: 'Global Services LLC', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 65000, midSalary: 75000, maxSalary: 85000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56025', postingStatus: 'Externally Posted', jobTitle: 'Collections Specialist', client: 'PINNACLE INSURANCE', hiringManager: 'Thomas Lee', requisitionOwner: 'Sofia Reyes', primaryRecruiter: 'Sofia Reyes', location: 'San Salvador', jobPostingCity: 'San Salvador', jobPostingState: 'San Salvador', jobPostingCountry: 'El Salvador', numberOfOpenings: '12', vertical: 'Collections', legalEntity: 'Pinnacle Holdings', workShift: 'Overnight Shift', employeeClass: 'Employee', minSalary: 32000, midSalary: 38000, maxSalary: 44000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56026', postingStatus: 'Externally Posted', jobTitle: 'Workforce Management Analyst', client: 'NEXUS HEALTHCARE', hiringManager: 'Rachel Adams', requisitionOwner: 'Daniel Cruz', primaryRecruiter: 'Daniel Cruz', location: 'Manila', jobPostingCity: 'Manila', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '2', vertical: 'Operations', legalEntity: 'Nexus Operations', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 50000, midSalary: 58000, maxSalary: 66000, workInOffice: 'No', isHybrid: 'Yes' },
  { requisitionId: '56027', postingStatus: 'Externally Posted', jobTitle: 'Trainer - New Hire Programs', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Sarah Wilson', requisitionOwner: 'Grace Garay', primaryRecruiter: 'Grace Garay', location: 'Davao', jobPostingCity: 'Davao', jobPostingState: 'Davao Region', jobPostingCountry: 'Philippines', numberOfOpenings: '3', vertical: 'Training & Development', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 45000, midSalary: 52000, maxSalary: 58000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56028', postingStatus: 'Externally Posted', jobTitle: 'Junior Software Developer (Intern)', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'David Chen', requisitionOwner: 'Maria Rodriguez', primaryRecruiter: 'Maria Rodriguez', location: 'BGC Taguig', jobPostingCity: 'Taguig', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '5', vertical: 'Information Technology', legalEntity: 'Global Services LLC', workShift: 'Day Shift', employeeClass: 'Intern', minSalary: 18000, midSalary: 22000, maxSalary: 26000, workInOffice: 'Yes', isHybrid: 'Yes' },

  // ===== 8 Internally Posted =====
  { requisitionId: '56029', postingStatus: 'Internally Posted', jobTitle: 'Senior Operations Manager', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Michael Chen', requisitionOwner: 'Jennifer Martinez', primaryRecruiter: 'Jennifer Martinez', location: 'Manila', jobPostingCity: 'Manila', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '1', vertical: 'Operations', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 95000, midSalary: 110000, maxSalary: 125000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56030', postingStatus: 'Internally Posted', jobTitle: 'HR Business Partner', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'Patricia Wong', requisitionOwner: 'Lisa Chen', primaryRecruiter: 'Lisa Chen', location: 'BGC Taguig', jobPostingCity: 'Taguig', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '1', vertical: 'Human Resources', legalEntity: 'Global Services LLC', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 72000, midSalary: 85000, maxSalary: 98000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56031', postingStatus: 'Internally Posted', jobTitle: 'Finance Analyst II', client: 'PINNACLE INSURANCE', hiringManager: 'Robert Johnson', requisitionOwner: 'Sofia Reyes', primaryRecruiter: 'Sofia Reyes', location: 'Bogota', jobPostingCity: 'Bogota', jobPostingState: 'Bogota D.C.', jobPostingCountry: 'Colombia', numberOfOpenings: '2', vertical: 'Finance', legalEntity: 'Pinnacle Holdings', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 58000, midSalary: 68000, maxSalary: 78000, workInOffice: 'No', isHybrid: 'Yes' },
  { requisitionId: '56032', postingStatus: 'Internally Posted', jobTitle: 'Senior Quality Coach', client: 'NEXUS HEALTHCARE', hiringManager: 'Amanda Foster', requisitionOwner: 'Carlos Mendez', primaryRecruiter: 'Carlos Mendez', location: 'Mexico City', jobPostingCity: 'Mexico City', jobPostingState: 'Distrito Federal', jobPostingCountry: 'Mexico', numberOfOpenings: '2', vertical: 'Quality Assurance', legalEntity: 'Nexus Operations', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 55000, midSalary: 63000, maxSalary: 71000, workInOffice: 'Yes', isHybrid: 'No' },
  { requisitionId: '56033', postingStatus: 'Internally Posted', jobTitle: 'Project Coordinator', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Sarah Wilson', requisitionOwner: 'Grace Garay', primaryRecruiter: 'Grace Garay', location: 'Clark 01', jobPostingCity: 'Clark', jobPostingState: 'Pampanga', jobPostingCountry: 'Philippines', numberOfOpenings: '1', vertical: 'Operations', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 50000, midSalary: 58000, maxSalary: 66000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56034', postingStatus: 'Internally Posted', jobTitle: 'Information Security Analyst', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'David Chen', requisitionOwner: 'James Park', primaryRecruiter: 'James Park', location: 'Manila', jobPostingCity: 'Manila', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '1', vertical: 'Information Technology', legalEntity: 'Global Services LLC', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 78000, midSalary: 90000, maxSalary: 102000, workInOffice: 'No', isHybrid: 'Yes' },
  { requisitionId: '56035', postingStatus: 'Internally Posted', jobTitle: 'Workforce Planning Lead', client: 'PINNACLE INSURANCE', hiringManager: 'Jennifer Martinez', requisitionOwner: 'Robert Kim', primaryRecruiter: 'Robert Kim', location: 'San Salvador', jobPostingCity: 'San Salvador', jobPostingState: 'San Salvador', jobPostingCountry: 'El Salvador', numberOfOpenings: '1', vertical: 'Operations', legalEntity: 'Pinnacle Holdings', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 60000, midSalary: 70000, maxSalary: 80000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56036', postingStatus: 'Internally Posted', jobTitle: 'Learning & Development Specialist', client: 'NEXUS HEALTHCARE', hiringManager: 'Rachel Adams', requisitionOwner: 'Daniel Cruz', primaryRecruiter: 'Daniel Cruz', location: 'BGC Taguig', jobPostingCity: 'Taguig', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '2', vertical: 'Training & Development', legalEntity: 'Nexus Operations', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 52000, midSalary: 60000, maxSalary: 68000, workInOffice: 'Yes', isHybrid: 'Yes' },

  // ===== 3 formerly "Both Posted" — now Externally Posted (Both retired) =====
  { requisitionId: '56037', postingStatus: 'Externally Posted', jobTitle: 'Director of Operations - APAC', client: 'CREDIT ONE FINANCIAL', hiringManager: 'Michael Chen', requisitionOwner: 'Jennifer Martinez', primaryRecruiter: 'Jennifer Martinez', location: 'Manila', jobPostingCity: 'Manila', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '1', vertical: 'Operations', legalEntity: 'TechCorp Inc.', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 140000, midSalary: 165000, maxSalary: 190000, workInOffice: 'Yes', isHybrid: 'Yes' },
  { requisitionId: '56038', postingStatus: 'Externally Posted', jobTitle: 'Senior Solutions Architect', client: 'GLOBAL TECH SOLUTIONS', hiringManager: 'David Chen', requisitionOwner: 'Maria Rodriguez', primaryRecruiter: 'Maria Rodriguez', location: 'BGC Taguig', jobPostingCity: 'Taguig', jobPostingState: 'Metro Manila', jobPostingCountry: 'Philippines', numberOfOpenings: '2', vertical: 'Information Technology', legalEntity: 'Global Services LLC', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 110000, midSalary: 130000, maxSalary: 150000, workInOffice: 'No', isHybrid: 'Yes' },
  { requisitionId: '56039', postingStatus: 'Externally Posted', jobTitle: 'Vice President of Customer Experience', client: 'PINNACLE INSURANCE', hiringManager: 'Patricia Wong', requisitionOwner: 'Robert Kim', primaryRecruiter: 'Robert Kim', location: 'Bogota', jobPostingCity: 'Bogota', jobPostingState: 'Bogota D.C.', jobPostingCountry: 'Colombia', numberOfOpenings: '1', vertical: 'Customer Service', legalEntity: 'Pinnacle Holdings', workShift: 'Day Shift', employeeClass: 'Employee', minSalary: 175000, midSalary: 200000, maxSalary: 230000, workInOffice: 'No', isHybrid: 'Yes' },
];

function buildRequisition(spec: RequisitionSpec) {
  const today = new Date();
  const targetHire = new Date(today);
  targetHire.setDate(targetHire.getDate() + 60);
  const trainingStart = new Date(today);
  trainingStart.setDate(trainingStart.getDate() + 30);
  const trainingEnd = new Date(today);
  trainingEnd.setDate(trainingEnd.getDate() + 60);
  const postingStart = new Date(today);
  postingStart.setDate(postingStart.getDate() - 7);
  const postingEnd = new Date(today);
  postingEnd.setDate(postingEnd.getDate() + 30);

  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const isExternal = spec.postingStatus === 'Externally Posted';
  const isInternal = spec.postingStatus === 'Internally Posted';
  const jobPostingType = isExternal ? 'External' : 'Internal';

  return {
    id: `req-seed-additional-${spec.requisitionId}`,
    requisitionId: spec.requisitionId,
    client: spec.client,
    jobTitle: spec.jobTitle,
    hiringManager: spec.hiringManager,
    requisitionOwner: spec.requisitionOwner,
    location: spec.location,
    numberOfOpenings: spec.numberOfOpenings,
    candidates: '0',
    hired: '0',
    posting: 'Published',
    postingStatus: spec.postingStatus,
    status: 'Open',
    requisitionCategory: 'Agent/Hourly',
    requisitionType: 'New Position',
    employeeClass: spec.employeeClass,
    legalEntity: spec.legalEntity,
    vertical: spec.vertical,
    // Profit/cost centers are derived from the client by
    // `normalizeRequisitionFields` (CLIENT_TO_PROFIT_CENTER /
    // CLIENT_TO_COST_CENTER), so we leave them blank here and let the
    // shared mapping pick the canonical foundation_objects code. The
    // previous synthesised "<Client>-<XYZ>" strings rendered as garbage
    // "Name (Code)" duplicates on the Requisition Detail form.
    profitCenter: '',
    functionalArea: 'Operations',
    functionalSubArea: 'Support',
    costCenter: '',
    targetHireDate: fmt(targetHire),
    targetedSalary: `$${spec.midSalary.toLocaleString()}`,
    workInOffice: spec.workInOffice,
    isHybrid: spec.isHybrid,
    onsiteAtLocation: spec.workInOffice === 'Yes' ? spec.location : '',
    byod: 'No',
    workShift: spec.workShift,
    trainer: 'TBD',
    languageRequirements: 'English',
    competencyIndicator: 'Intermediate',
    minimumSalary: `$${spec.minSalary.toLocaleString()}`,
    midPointSalary: `$${spec.midSalary.toLocaleString()}`,
    maximumSalary: `$${spec.maxSalary.toLocaleString()}`,

    hiringManagerTeam: `${spec.vertical} Team`,
    primaryRecruiter: spec.primaryRecruiter,
    recruitingTeam: 'Recruiting Team 1',
    primaryCoordinator: 'Jennifer Martinez',
    coordinatorTeam: 'HR Coordinators',
    tier: 'Tier 1',
    finalApprovalDate: fmt(today),
    closeDate: null,
    lastUpdatedDate: today.toISOString(),
    isEmailNeeded: 'Yes',
    isTrainingInOffice: spec.workInOffice === 'Yes' ? 'Yes' : 'No',
    willHaveDirectReports: spec.jobTitle.match(/Manager|Director|VP|Vice President|Lead/) ? 'Yes' : 'No',
    relocationAssistance: 'No',
    immigrationAssistance: 'No',
    travelRequired: 'No',
    isCallPhoneNeeded: 'Yes',
    isLaptopNeeded: 'Yes',
    isOpsInterviewRequired: 'Yes',
    trainingStartDate: fmt(trainingStart),
    trainingEndDate: fmt(trainingEnd),
    programRequiresNesting: 'Yes',

    createdAt: today,
    updatedAt: today,

    // Stable, deterministic link id so reseeds stay idempotent and the
    // View Job Posting modal / Share dialog can render the apply URL.
    // Required because posting='Published' must always carry a non-null
    // jobPostingLinkId.
    jobPostingLinkId: `jp-seed-${spec.requisitionId}`,

    jobPostingCity: spec.jobPostingCity,
    jobPostingState: spec.jobPostingState,
    jobPostingCountry: spec.jobPostingCountry,
    jobPostingType,
    jobPostingStartDate: fmt(postingStart),
    jobPostingEndDate: fmt(postingEnd),

    comments: [],
    approvals: [
      {
        approver: spec.hiringManager,
        role: 'Hiring Manager',
        status: 'Approved',
        date: fmt(today),
        comments: 'Approved',
      },
    ],

    jobPostingHeader: `<h1>${spec.jobTitle} - ${spec.jobPostingCity}, ${spec.jobPostingCountry}</h1>`,
    jobPostingDescription: `
      <h2>About the Role</h2>
      <p>${spec.client} is hiring a ${spec.jobTitle} in ${spec.jobPostingCity}, ${spec.jobPostingCountry}. This role is posted ${spec.postingStatus.toLowerCase()}.</p>
      <h3>Position Details</h3>
      <ul>
        <li><strong>Location:</strong> ${spec.location}</li>
        <li><strong>Employment Type:</strong> ${spec.employeeClass}</li>
        <li><strong>Shift:</strong> ${spec.workShift}</li>
        <li><strong>Openings:</strong> ${spec.numberOfOpenings}</li>
      </ul>
      <h3>Compensation</h3>
      <ul>
        <li>$${spec.minSalary.toLocaleString()} - $${spec.maxSalary.toLocaleString()}</li>
      </ul>
    `,
    jobPostingFooter: `<p><strong>${spec.client} is an Equal Opportunity Employer.</strong></p>`,
    _isInternalPosting: isInternal, // not stored; kept for clarity in source
  };
}

export async function seedAdditionalRequisitions() {
  console.log('Seeding additional requisitions (idempotent, posting-status mix)...');

  const rows = SPECS.map((spec) => {
    const built = buildRequisition(spec);
    // Strip the helper-only flag before insert.
    const { _isInternalPosting: _drop, ...insertable } = built;
    return normalizeRequisitionFields(insertable);
  });

  // Insert with ON CONFLICT (requisition_id) DO NOTHING so this is fully
  // idempotent: existing rows (and any UI edits to them) are preserved.
  const result = await db
    .insert(requisitionsTable)
    .values(rows)
    .onConflictDoNothing({ target: requisitionsTable.requisitionId })
    .returning({ requisitionId: requisitionsTable.requisitionId });

  const inserted = result.length;
  const skipped = SPECS.length - inserted;

  // One-time idempotent migration for the formerly "Both Posted" rows
  // (56037-56039). The "Both" posting option was retired; force these
  // legacy rows onto the canonical 'Externally Posted' value so existing
  // databases match the seed source. Safe to re-run.
  await db.execute(sql`
    UPDATE requisitions
    SET posting_status = 'Externally Posted',
        job_posting_type = 'External'
    WHERE requisition_id IN ('56037', '56038', '56039')
      AND (posting_status = 'Both Posted' OR job_posting_type = 'Both')
  `);
  await db.execute(sql`
    UPDATE job_postings
    SET posting_type = 'External'
    WHERE posting_type = 'Both'
  `);

  // Sanity check counts by posting status across the whole table.
  const counts = await db.execute(sql`
    SELECT posting_status, COUNT(*)::int AS count
    FROM requisitions
    GROUP BY posting_status
    ORDER BY posting_status
  `);

  const summary = (counts as any).rows
    ? (counts as any).rows.map((r: any) => `${r.posting_status}=${r.count}`).join(', ')
    : 'unavailable';

  console.log(
    `Additional requisitions seeded: inserted=${inserted}, skipped(existing)=${skipped}. Posting status totals: ${summary}`,
  );
}
