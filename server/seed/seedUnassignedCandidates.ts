import { db } from '../storage.js';
import { candidates as candidatesTable } from '@workspace/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

/**
 * Idempotent seeder for "Not Assigned" candidate leads — people whose data we
 * have but who have not applied to a specific job opening yet. These are
 * captured from sources like refer-a-friend, marketing campaigns, manual
 * addition, resignations, and website subscriptions.
 *
 * candidateId prefix: CAND-NA-<NN> (never collides with main CAND-NNN sequence).
 * requisitionId is NULL — the FK allows nullable values, so no FK violation.
 * All other not-null columns receive sensible defaults for a lead record.
 * Gated behind SEED_RESET=1 for destructive resets; otherwise insert-missing only.
 */

const UNASSIGNED_LEADS: Array<{
  candidateId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  source: string;
  city: string;
  state: string;
  geoRegion: string;
  currentJobTitle: string;
  currentCompany: string;
  yearsOfExperience: string;
  status: string;
  subStatus: string;
}> = [
  {
    candidateId: 'CAND-NA-01',
    firstName: 'Marco',
    lastName: 'Villanueva',
    email: 'marco.villanueva.na@example.com',
    phone: '+63-917-601-0001',
    source: 'Refer a Friend',
    city: 'Quezon City',
    state: 'Metro Manila',
    geoRegion: 'PHL',
    currentJobTitle: 'Customer Service Agent',
    currentCompany: 'Concentrix',
    yearsOfExperience: '1-2 years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
  {
    candidateId: 'CAND-NA-02',
    firstName: 'Sophia',
    lastName: 'Castillo',
    email: 'sophia.castillo.na@example.com',
    phone: '+63-917-601-0002',
    source: 'Marketing Campaign',
    city: 'Cebu City',
    state: 'Cebu',
    geoRegion: 'PHL',
    currentJobTitle: 'Sales Associate',
    currentCompany: 'SM Retail',
    yearsOfExperience: '3-5 years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
  {
    candidateId: 'CAND-NA-03',
    firstName: 'Aaron',
    lastName: 'Reyes',
    email: 'aaron.reyes.na@example.com',
    phone: '+63-917-601-0003',
    source: 'Manual Addition',
    city: 'Davao City',
    state: 'Davao del Sur',
    geoRegion: 'PHL',
    currentJobTitle: 'Data Entry Clerk',
    currentCompany: 'Freelance',
    yearsOfExperience: '1-2 years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
  {
    candidateId: 'CAND-NA-04',
    firstName: 'Lena',
    lastName: 'Morales',
    email: 'lena.morales.na@example.com',
    phone: '+63-917-601-0004',
    source: 'Resignation',
    city: 'Makati',
    state: 'Metro Manila',
    geoRegion: 'PHL',
    currentJobTitle: 'Quality Analyst',
    currentCompany: 'Teleperformance',
    yearsOfExperience: '3-5 years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
  {
    candidateId: 'CAND-NA-05',
    firstName: 'Daniel',
    lastName: 'Santos',
    email: 'daniel.santos.na@example.com',
    phone: '+63-917-601-0005',
    source: 'Website Subscription',
    city: 'Pasig',
    state: 'Metro Manila',
    geoRegion: 'PHL',
    currentJobTitle: 'Technical Support Specialist',
    currentCompany: 'Accenture',
    yearsOfExperience: '5+ years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
  {
    candidateId: 'CAND-NA-06',
    firstName: 'Maria',
    lastName: 'Bautista',
    email: 'maria.bautista.na@example.com',
    phone: '+63-917-601-0006',
    source: 'Refer a Friend',
    city: 'Angeles City',
    state: 'Pampanga',
    geoRegion: 'PHL',
    currentJobTitle: 'Collections Agent',
    currentCompany: 'Alorica',
    yearsOfExperience: '3-5 years',
    status: 'New Lead',
    subStatus: 'Under review',
  },
  {
    candidateId: 'CAND-NA-07',
    firstName: 'James',
    lastName: 'Aquino',
    email: 'james.aquino.na@example.com',
    phone: '+63-917-601-0007',
    source: 'Marketing Campaign',
    city: 'Taguig',
    state: 'Metro Manila',
    geoRegion: 'PHL',
    currentJobTitle: 'Team Lead',
    currentCompany: 'TaskUs',
    yearsOfExperience: '5+ years',
    status: 'New Lead',
    subStatus: 'Under review',
  },
  {
    candidateId: 'CAND-NA-08',
    firstName: 'Kristine',
    lastName: 'Dela Rosa',
    email: 'kristine.delarosa.na@example.com',
    phone: '+63-917-601-0008',
    source: 'Website Subscription',
    city: 'Iloilo City',
    state: 'Iloilo',
    geoRegion: 'PHL',
    currentJobTitle: 'Customer Service Representative',
    currentCompany: 'TTEC',
    yearsOfExperience: '1-2 years',
    status: 'New Lead',
    subStatus: 'Pending review',
  },
];

export async function seedUnassignedCandidates(): Promise<void> {
  let inserted = 0;
  let skipped = 0;

  for (const lead of UNASSIGNED_LEADS) {
    const existing = await db
      .select({ id: candidatesTable.id })
      .from(candidatesTable)
      .where(eq(candidatesTable.candidateId, lead.candidateId))
      .limit(1);

    if (existing.length > 0) {
      skipped++;
      continue;
    }

    await db.insert(candidatesTable).values({
      id: crypto.randomUUID(),
      email: lead.email,
      phone: lead.phone,
      fullName: `${lead.firstName} ${lead.lastName}`,
      candidateId: lead.candidateId,
      requisitionId: null,
      applicationId: '',
      applicationDate: new Date().toISOString().split('T')[0],
      requisitionOwner: 'Unassigned',
      hiringManager: 'Unassigned',
      client: '',
      workLocation: '',
      targetHireDate: '',
      status: lead.status,
      subStatus: lead.subStatus,
      documentStatus: '',
      firstName: lead.firstName,
      lastName: lead.lastName,
      preferredName: lead.firstName,
      currentJobTitle: lead.currentJobTitle,
      currentCompany: lead.currentCompany,
      yearsOfExperience: lead.yearsOfExperience,
      source: lead.source,
      city: lead.city,
      state: lead.state,
      geoRegion: lead.geoRegion,
      gender: 'Prefer not to say',
      maritalStatus: 'Unknown',
      primaryLanguage: 'English',
      countryOfBirth: 'Philippines',
      nationality: 'Filipino',
      postalCode: '',
      skills: ['Customer Service', 'Communication'],
      emergencyContacts: [],
      recruiter: 'Unassigned',
      priority: 'Medium',
    });
    inserted++;
  }

  if (inserted > 0 || skipped > 0) {
    console.log(
      `Unassigned candidate leads: ${inserted} inserted, ${skipped} already existed.`,
    );
  }
}
