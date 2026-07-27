import { db } from '../storage.js';
import { recruitmentRoles, roleUsers } from '@workspace/db/schema';
import { sql, notInArray } from 'drizzle-orm';

const ROLES = [
  { id: 'role-001', name: 'Super Talent Admin',      effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-002', name: 'Recruiter',               effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-003', name: 'Confidential Recruiter',  effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-004', name: 'Hiring Manager',          effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-005', name: "Requisition Owner",       effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-006', name: "Hiring Manager's Team",   effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-007', name: 'Primary Recruiter',       effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-008', name: 'Recruiting Team',         effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-009', name: 'Primary Coordinator',     effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
  { id: 'role-010', name: 'Coordinator Team',        effectiveDate: '2025-01-01', endDate: null as string | null, createdBy: 'admin@iqor.com' },
];

const ROLE_USERS = [
  { id: 'ru-001', roleId: 'role-001', domainId: 'michael.brown',     jobTitle: 'Quality Assurance Analyst',        workLocation: 'Clark 01' },
  { id: 'ru-002', roleId: 'role-001', domainId: 'sarah.johnson',     jobTitle: 'Customer Success Specialist',      workLocation: 'Davao' },
  { id: 'ru-003', roleId: 'role-001', domainId: 'david.chang',       jobTitle: 'Director of Operations',           workLocation: 'Plano 07' },
  { id: 'ru-004', roleId: 'role-002', domainId: 'jennifer.martinez', jobTitle: 'Agent',                            workLocation: 'Medellin' },
  { id: 'ru-005', roleId: 'role-002', domainId: 'lisa.thompson',     jobTitle: 'Senior Agent',                     workLocation: 'Davao' },
  { id: 'ru-006', roleId: 'role-002', domainId: 'rachel.adams',      jobTitle: 'Learning & Development Specialist', workLocation: 'Fairview' },
  { id: 'ru-007', roleId: 'role-003', domainId: 'carlos.ramirez',    jobTitle: 'Sales Representative',             workLocation: 'Plano 07' },
  { id: 'ru-008', roleId: 'role-003', domainId: 'patricia.nguyen',   jobTitle: 'Quality Analyst',                  workLocation: 'Clark 01' },
];

export async function seedRoles() {
  console.log('Reconciling recruitment_roles to canonical list...');

  await db.insert(recruitmentRoles)
    .values(ROLES)
    .onConflictDoUpdate({
      target: recruitmentRoles.id,
      set: {
        name: sql`EXCLUDED.name`,
        effectiveDate: sql`EXCLUDED.effective_date`,
        endDate: sql`EXCLUDED.end_date`,
      },
    });

  const canonicalIds = ROLES.map(r => r.id);
  await db.delete(recruitmentRoles).where(notInArray(recruitmentRoles.id, canonicalIds));

  await db.insert(roleUsers)
    .values(ROLE_USERS)
    .onConflictDoUpdate({
      target: roleUsers.id,
      set: {
        domainId: sql`EXCLUDED.domain_id`,
        jobTitle: sql`EXCLUDED.job_title`,
        workLocation: sql`EXCLUDED.work_location`,
      },
    });

  console.log(`Reconciled ${ROLES.length} roles and seeded ${ROLE_USERS.length} role users.`);
}
