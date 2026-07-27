import {
  CandidateStorage,
  CandidateDocumentStorage,
  CandidateOfferStorage,
  CandidateCommunicationStorage,
} from '../storage.js';

export async function seedCandidateData() {
  try {
    console.log('Seeding extended candidate data for CAND-002 (Juan Meneses)...');

    const allCandidates = await CandidateStorage.getAll();
    const target = allCandidates.find((c: any) => c.candidateId === 'CAND-002');
    if (!target) {
      console.log('CAND-002 not found, skipping extended candidate data seed');
      return;
    }
    const candidateId = target.id;

    const SEED_RESET = process.env.SEED_RESET === '1';
    const needsProfileUpdate =
      target.fullName !== 'Juan Meneses' || !target.interviewData;
    if (needsProfileUpdate && !SEED_RESET) {
      console.log(
        'CAND-002 profile differs from seed defaults; keeping UI edits. ' +
          'Re-run with SEED_RESET=1 to overwrite with seed data.',
      );
    }
    if (needsProfileUpdate && SEED_RESET) {
      await CandidateStorage.update(candidateId, {
        firstName: 'Juan',
        lastName: 'Meneses',
        fullName: 'Juan Meneses',
        preferredName: 'Juan',
        email: 'juan.meneses@example.com',
        educationLevel: "Bachelor's Degree",
        skills: [
          'JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL',
          'System Design', 'Team Leadership', 'Customer Service',
        ],
        interviewData: {
          education: [
            {
              degree: "Bachelor of Science in Computer Science",
              institution: "University of the Philippines",
              graduationYear: 2015,
              honors: "Cum Laude",
            },
            {
              degree: "Senior High School - STEM",
              institution: "Manila Science High School",
              graduationYear: 2011,
              honors: null,
            },
          ],
          workExperience: [
            {
              company: "Concentrix",
              title: "Senior Software Engineer",
              startDate: "2020-03",
              endDate: "Present",
              description:
                "Led a team of 6 engineers building customer service automation tools. Increased deflection rate by 32%.",
            },
            {
              company: "Accenture",
              title: "Software Engineer",
              startDate: "2017-06",
              endDate: "2020-02",
              description:
                "Built backend services for telecom clients across APAC. Owned the billing reconciliation pipeline.",
            },
            {
              company: "TaskUs",
              title: "Junior Developer",
              startDate: "2015-08",
              endDate: "2017-05",
              description:
                "Front-end work on internal dashboards used by 1,200+ agents.",
            },
          ],
          references: [
            {
              name: "Maria Santos",
              title: "Engineering Manager, Concentrix",
              email: "maria.santos@example.com",
              phone: "+63-917-555-0142",
              relationship: "Direct Manager (3 years)",
            },
            {
              name: "Robert Chen",
              title: "VP Engineering, Accenture",
              email: "robert.chen@example.com",
              phone: "+63-917-555-0098",
              relationship: "Skip-level Manager",
            },
          ],
          comments: [
            {
              author: "Grace Garay",
              date: "2024-02-01",
              text: "Strong technical screen. Excellent communication and culture fit. Recommending for manager interview.",
            },
            {
              author: "Sarah Wilson",
              date: "2024-02-08",
              text: "Manager interview went very well. Candidate has the leadership profile we need. Moving to verbal offer.",
            },
            {
              author: "Grace Garay",
              date: "2024-02-12",
              text: "Verbal offer accepted. Sending legal offer letter today.",
            },
          ],
          interviews: [
            {
              type: "Recruiter Interview",
              date: "2024-02-05",
              interviewer: "Grace Garay",
              outcome: "Pass",
            },
            {
              type: "Manager Interview",
              date: "2024-02-08",
              interviewer: "Sarah Wilson",
              outcome: "Pass",
            },
          ],
        },
      });
      console.log('CAND-002 enriched as Juan Meneses with extended profile');
    }

    const existingOffers = await CandidateOfferStorage.getByCandidateId(candidateId);
    const existingDocs = await CandidateDocumentStorage.getByCandidateId(candidateId);
    const existingComms = await CandidateCommunicationStorage.getByCandidateId(candidateId);
    const hasOffers = existingOffers && existingOffers.length > 0;
    const hasStandardDocs = existingDocs.some((d: any) => d.category !== 'preonboarding');
    const hasPreonboardingDocs = existingDocs.some((d: any) => d.category === 'preonboarding');
    const hasComms = existingComms && existingComms.length > 0;

    if (hasOffers && hasStandardDocs && hasPreonboardingDocs && hasComms) {
      console.log('Extended candidate data already seeded');
      return;
    }

    const offers = [
      {
        id: `offer-verbal-${candidateId}`,
        candidateId,
        offerType: 'verbal',
        jobTitle: 'Senior Software Engineer',
        salary: '$95,000',
        templateId: null,
        recruiter: 'Grace Garay',
        fileName: 'Verbal_Offer_CAND-002.pdf',
        filePath: '/offers/verbal_offer.pdf',
        status: 'sent',
        sentDate: new Date('2024-02-10'),
        acceptedDate: null,
        rejectedDate: null,
        createdAt: new Date(),
        metadata: null,
      },
      {
        id: `offer-legal-${candidateId}`,
        candidateId,
        offerType: 'legal',
        jobTitle: 'Senior Software Engineer',
        salary: '$95,000',
        templateId: null,
        recruiter: 'Grace Garay',
        fileName: 'Legal_Offer_CAND-002.pdf',
        filePath: '/offers/legal_offer.pdf',
        status: 'sent',
        sentDate: new Date('2024-02-12'),
        acceptedDate: null,
        rejectedDate: null,
        createdAt: new Date(),
        metadata: null,
      },
    ];

    if (!hasOffers) {
      for (const offer of offers) await CandidateOfferStorage.create(offer);
      console.log('CAND-002 offers seeded:', offers.length);
    }

    const documents = [
      {
        id: `doc-${candidateId}-1`,
        candidateId,
        documentType: 'Resume',
        fileName: 'CAND-002_Resume.pdf',
        filePath: '/documents/resume.pdf',
        status: 'Uploaded',
        verificationStatus: 'verified',
        uploadedAt: new Date('2024-02-05'),
        mandatory: true,
        metadata: null,
      },
      {
        id: `doc-${candidateId}-2`,
        candidateId,
        documentType: 'ID Proof',
        fileName: 'CAND-002_ID.pdf',
        filePath: '/documents/id.pdf',
        status: 'Uploaded',
        verificationStatus: 'verified',
        uploadedAt: new Date('2024-02-06'),
        mandatory: true,
        metadata: null,
      },
      {
        id: `doc-${candidateId}-3`,
        candidateId,
        documentType: 'Background Check',
        fileName: 'CAND-002_BGC.pdf',
        filePath: '/documents/bgc.pdf',
        status: 'Validated',
        verificationStatus: 'pending',
        uploadedAt: new Date('2024-02-08'),
        mandatory: true,
        metadata: null,
      },
      {
        id: `doc-${candidateId}-4`,
        candidateId,
        documentType: 'Tax Forms',
        fileName: '',
        filePath: null,
        status: 'Pending',
        verificationStatus: 'unverified',
        uploadedAt: new Date(),
        mandatory: true,
        metadata: null,
      },
      {
        id: `doc-${candidateId}-5`,
        candidateId,
        documentType: 'Bank Details',
        fileName: '',
        filePath: null,
        status: 'Pending',
        verificationStatus: 'unverified',
        uploadedAt: new Date(),
        mandatory: false,
        metadata: null,
      },
    ];

    if (!hasStandardDocs) {
      for (const doc of documents) await CandidateDocumentStorage.create(doc);
      console.log('CAND-002 documents seeded:', documents.length);
    }

    const preonboardingDocs = [
      {
        id: `preonboard-${candidateId}-1`,
        candidateId,
        documentType: 'Preonboarding',
        fileName: 'BIR_Certification_2316.pdf',
        filePath: '/documents/bir_certification.pdf',
        status: 'Pending Signature',
        verificationStatus: 'unverified',
        uploadedAt: new Date('2025-05-22'),
        mandatory: true,
        metadata: null,
        signatureData: null,
        signedBy: null,
        signedDate: null,
        category: 'preonboarding',
        displayName: 'BIR Certification of Non-Submission of 2316',
      },
      {
        id: `preonboard-${candidateId}-2`,
        candidateId,
        documentType: 'Preonboarding',
        fileName: 'New_Hire_Acknowledgement_PHL.pdf',
        filePath: '/documents/new_hire_ack.pdf',
        status: 'Pending Signature',
        verificationStatus: 'unverified',
        uploadedAt: new Date('2025-05-22'),
        mandatory: true,
        metadata: null,
        signatureData: null,
        signedBy: null,
        signedDate: null,
        category: 'preonboarding',
        displayName: 'New Hire Acknowledgement PHL',
      },
    ];

    if (!hasPreonboardingDocs) {
      for (const pdoc of preonboardingDocs) await CandidateDocumentStorage.create(pdoc);
      console.log('CAND-002 preonboarding documents seeded:', preonboardingDocs.length);
    }

    const communications = [
      {
        id: `comm-${candidateId}-1`,
        candidateId,
        type: 'email',
        title: 'Interview Invitation',
        description: 'You have been invited to interview for the Senior Software Engineer position',
        content:
          'Dear Candidate,\n\nWe are pleased to invite you to interview for the Senior Software Engineer position at iQor. The interview will be scheduled for February 5th, 2024 at 10:00 AM.\n\nPlease confirm your availability.\n\nBest regards,\nGrace Garay\nTalent Acquisition Team',
        sentAt: new Date('2024-02-01'),
        metadata: null,
      },
      {
        id: `comm-${candidateId}-2`,
        candidateId,
        type: 'email',
        title: 'Verbal Offer Extended',
        description: 'Verbal offer has been extended for your application',
        content:
          'Dear Candidate,\n\nCongratulations! We are pleased to extend a verbal offer for the Senior Software Engineer position. Your starting salary will be $95,000 per year.\n\nA formal written offer will be sent to you shortly.\n\nBest regards,\nGrace Garay\nTalent Acquisition Team',
        sentAt: new Date('2024-02-10'),
        metadata: null,
      },
      {
        id: `comm-${candidateId}-3`,
        candidateId,
        type: 'email',
        title: 'Legal Offer Letter',
        description: 'Your official offer letter is ready for review',
        content:
          'Dear Candidate,\n\nPlease find attached your official offer letter for the Senior Software Engineer position. Please review the document carefully and sign electronically.\n\nIf you have any questions, please don\'t hesitate to reach out.\n\nBest regards,\nGrace Garay\nTalent Acquisition Team',
        sentAt: new Date('2024-02-12'),
        metadata: null,
      },
      {
        id: `comm-${candidateId}-4`,
        candidateId,
        type: 'email',
        title: 'Document Upload Request',
        description: 'Please upload the required pre-employment documents',
        content:
          'Dear Candidate,\n\nAs part of your onboarding process, please upload the following documents:\n- Tax Forms\n- Bank Details\n- Proof of Address\n\nYou can upload these documents through your candidate portal.\n\nBest regards,\nHR Team',
        sentAt: new Date('2024-02-14'),
        metadata: null,
      },
    ];

    if (!hasComms) {
      for (const comm of communications) await CandidateCommunicationStorage.create(comm);
      console.log('CAND-002 communications seeded:', communications.length);
    }

    console.log('Extended candidate data seeding completed!');
  } catch (error) {
    console.error('Error seeding extended candidate data:', error);
  }
}
