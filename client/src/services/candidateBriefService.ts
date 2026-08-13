import type { Candidate } from '../types/candidate';
import type { CandidateBrief, CandidateBriefContent, RoleFitHighlight, SkillEvidence, RiskFlag, BriefTimelineEntry } from '../types/candidateBrief';

function simpleHash(data: string): string {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

function candidateSnapshotHash(candidate: Candidate): string {
  const snapshot = JSON.stringify({
    id: candidate.id,
    fullName: candidate.fullName,
    status: candidate.status,
    subStatus: candidate.subStatus,
    documentStatus: candidate.documentStatus,
    client: candidate.client,
    workLocation: candidate.workLocation,
    positionApplied: candidate.positionApplied,
    skills: candidate.skills,
    yearsOfExperience: candidate.yearsOfExperience,
    expectedSalary: candidate.expectedSalary,
    educationLevel: candidate.educationLevel,
    currentJobTitle: candidate.currentJobTitle,
    currentCompany: candidate.currentCompany,
    updatedAt: candidate.updatedAt,
  });
  return simpleHash(snapshot);
}

function formatDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

const STATUS_ORDER: string[] = [
  'Prescreening',
  'Preoffer Docs',
  'Verbal Offer',
  'Offer (Legal)',
  'Background Check',
  'PreHire Validation',
  'Ready for Hire',
  'New Hire',
  'Rejected / Withdraw',
];

// Keyed by uppercase client name to match the canonical Foundation Objects
// catalog (where client names are stored in uppercase) and to be tolerant
// of any presentation-cased values that might still flow through.
const CLIENT_SKILL_MAP: Record<string, string[]> = {
  'CREDIT ONE FINANCIAL': ['Customer Service', 'Communication', 'CRM Tools', 'Problem Solving', 'Data Entry'],
  'JCB': ['Account Management', 'Financial Analysis', 'Client Relations', 'Compliance', 'Reporting'],
  'AMAZON': ['Logistics Coordination', 'Process Optimization', 'Data Analysis', 'Team Collaboration', 'Inventory Management'],
  'GOOGLE': ['Technical Support', 'Cloud Platforms', 'Analytical Thinking', 'Documentation', 'Agile Methodologies'],
  'WALMART': ['Retail Operations', 'Supply Chain', 'Customer Experience', 'Merchandising', 'Point of Sale Systems'],
  'MICROSOFT': ['Software Development', 'Azure Cloud', 'Technical Communication', 'Project Management', 'Quality Assurance'],
};

const EVIDENCE_TEMPLATES: Record<string, string[]> = {
  'Customer Service': [
    'Managed 80+ customer inquiries daily with 95% satisfaction rating in previous BPO role',
    'Resolved escalated complaints within SLA targets for 18 months consecutively',
    'Trained 12 new agents on customer handling protocols at previous employer',
  ],
  'Communication': [
    'Demonstrated strong verbal and written skills during screening interview',
    'Bilingual capability noted; able to handle English and Spanish interactions',
    'Led team huddles and shift briefings for groups of 15+ agents',
  ],
  'CRM Tools': [
    'Proficient in Salesforce and Zendesk based on resume and screening notes',
    '3 years of hands-on CRM experience managing customer lifecycle data',
    'Completed Salesforce Admin certification (verified via resume)',
  ],
  'Problem Solving': [
    'Cited examples of reducing call handle time by 20% through process improvements',
    'Resolved complex billing disputes independently with minimal supervisor escalation',
    'Developed FAQ resource that reduced repeat inquiries by 15%',
  ],
  'Data Entry': [
    'Maintained 99.2% accuracy rate on data entry tasks in prior role',
    'Processed 200+ records daily in CRM system with zero critical errors',
    'Experienced with Excel, Google Sheets, and database entry platforms',
  ],
  'Account Management': [
    'Managed portfolio of 50+ client accounts with 98% retention rate',
    'Grew account revenue by 12% YoY through proactive relationship management',
    'Coordinated cross-functional teams to deliver client deliverables on time',
  ],
  'Financial Analysis': [
    'Prepared monthly financial reports and variance analysis for senior leadership',
    'Identified cost-saving opportunities resulting in $150K annual savings',
    'Proficient in financial modeling using Excel and Tableau',
  ],
  'Client Relations': [
    'Served as primary contact for key accounts generating $2M+ annual revenue',
    'Achieved NPS score of 85+ across managed client portfolio',
    'Resolved contract disputes and renewal negotiations for enterprise clients',
  ],
  'Compliance': [
    'Ensured 100% adherence to regulatory requirements across all managed accounts',
    'Conducted quarterly compliance audits and remediated findings within SLA',
    'Trained team members on updated compliance procedures and documentation',
  ],
  'Reporting': [
    'Created automated dashboards in Power BI reducing report generation time by 60%',
    'Delivered weekly KPI reports to stakeholders with actionable insights',
    'Standardized reporting templates across 3 departments',
  ],
  'Logistics Coordination': [
    'Coordinated shipments across 5 regional warehouses with 99.5% on-time delivery',
    'Managed vendor relationships and negotiated shipping contracts',
    'Reduced logistics costs by 8% through route optimization initiatives',
  ],
  'Process Optimization': [
    'Implemented lean methodologies reducing processing time by 25%',
    'Led kaizen events resulting in measurable efficiency improvements',
    'Documented and standardized 15+ SOPs for operational workflows',
  ],
  'Data Analysis': [
    'Analyzed large datasets using Python and SQL to identify business trends',
    'Built predictive models improving demand forecasting accuracy by 18%',
    'Presented data-driven recommendations to cross-functional leadership',
  ],
  'Team Collaboration': [
    'Worked effectively in cross-functional teams of 10+ members on major projects',
    'Facilitated daily standups and sprint retrospectives for agile team',
    'Mentored 5 junior team members on tools and processes',
  ],
  'Inventory Management': [
    'Maintained inventory accuracy of 99.7% across multiple warehouse locations',
    'Implemented cycle counting program reducing annual shrinkage by 30%',
    'Managed $5M+ inventory portfolio with optimal stock levels',
  ],
  'Technical Support': [
    'Resolved 50+ technical tickets daily with average resolution time under 4 hours',
    'Achieved 92% first-contact resolution rate for Tier 2 support issues',
    'Created knowledge base articles reducing repeat ticket volume by 20%',
  ],
  'Cloud Platforms': [
    'Certified in AWS Solutions Architect and Google Cloud Professional',
    'Deployed and managed cloud infrastructure for 10+ production applications',
    'Migrated on-premise systems to cloud reducing infrastructure costs by 40%',
  ],
  'Analytical Thinking': [
    'Identified root cause of recurring system failures saving 200+ hours annually',
    'Developed data-driven approach to prioritize support ticket backlog',
    'Applied statistical analysis to improve SLA compliance from 85% to 97%',
  ],
  'Documentation': [
    'Authored comprehensive technical documentation for 20+ internal systems',
    'Maintained up-to-date runbooks and troubleshooting guides for operations team',
    'Created onboarding documentation reducing new hire ramp-up time by 2 weeks',
  ],
  'Agile Methodologies': [
    'Practiced Scrum and Kanban across 3+ years of project delivery',
    'Served as Scrum Master for a team of 8 engineers delivering quarterly releases',
    'Facilitated sprint planning and retrospectives improving team velocity by 15%',
  ],
  'Retail Operations': [
    'Managed daily operations for store generating $3M+ annual revenue',
    'Supervised team of 25+ associates across multiple shifts',
    'Improved store operational efficiency score from 78% to 94%',
  ],
  'Supply Chain': [
    'Coordinated end-to-end supply chain for 500+ SKU product catalog',
    'Reduced supply chain lead time by 15% through vendor consolidation',
    'Implemented demand planning system improving forecast accuracy by 22%',
  ],
  'Customer Experience': [
    'Designed and implemented customer feedback program increasing NPS by 12 points',
    'Resolved escalated customer complaints with 98% positive outcome rate',
    'Trained 30+ staff on customer experience best practices',
  ],
  'Merchandising': [
    'Planned and executed seasonal merchandising displays across 10+ locations',
    'Increased category sales by 18% through strategic product placement',
    'Analyzed sales data to optimize assortment and markdown strategies',
  ],
  'Point of Sale Systems': [
    'Proficient in Oracle POS, Square, and NCR systems from prior retail roles',
    'Trained 20+ cashiers on POS operations and troubleshooting procedures',
    'Configured POS integrations with inventory and accounting systems',
  ],
  'Software Development': [
    'Built and maintained production applications using React, Node.js, and Python',
    'Contributed to open-source projects with 500+ GitHub stars',
    'Delivered 15+ features per quarter with comprehensive test coverage',
  ],
  'Azure Cloud': [
    'Azure Certified Developer with 4+ years of hands-on experience',
    'Designed and deployed microservices architecture on Azure Kubernetes Service',
    'Managed CI/CD pipelines using Azure DevOps for 8+ applications',
  ],
  'Technical Communication': [
    'Presented technical designs and architecture decisions to stakeholders',
    'Authored API documentation and developer guides for internal platforms',
    'Led technical brown-bag sessions and knowledge-sharing workshops',
  ],
  'Project Management': [
    'Managed projects with budgets up to $500K and cross-functional teams of 12+',
    'Delivered 95% of projects on time and within budget over 3 years',
    'Utilized Jira and Confluence for project tracking and documentation',
  ],
  'Quality Assurance': [
    'Designed and executed test plans covering 200+ test scenarios per release',
    'Reduced production defects by 35% through improved QA processes',
    'Implemented automated testing framework reducing regression testing time by 50%',
  ],
};

function getSkillsForCandidate(candidate: Candidate): string[] {
  if (candidate.skills && candidate.skills.length > 0) {
    return candidate.skills;
  }
  const clientSkills = CLIENT_SKILL_MAP[String(candidate.client ?? '').trim().toUpperCase()];
  if (clientSkills) {
    return clientSkills;
  }
  return ['Customer Service', 'Communication', 'CRM Tools', 'Problem Solving', 'Data Entry'];
}

function getEvidenceForSkill(skill: string, index: number): { evidence: string; source: 'Resume' | 'Form' | 'Notes' } {
  const templates = EVIDENCE_TEMPLATES[skill];
  const sources: ('Resume' | 'Form' | 'Notes')[] = ['Resume', 'Form', 'Notes'];
  if (templates && templates.length > 0) {
    const evidence = templates[index % templates.length];
    return { evidence, source: sources[index % sources.length] };
  }
  return {
    evidence: `Demonstrated competency in ${skill} based on application materials and screening`,
    source: sources[index % sources.length],
  };
}

function generateHighlights(candidate: Candidate): RoleFitHighlight[] {
  const role = candidate.positionApplied || 'Agent';
  const years = candidate.yearsOfExperience ? parseInt(candidate.yearsOfExperience) : undefined;
  const location = candidate.workLocation || 'Not specified';
  const client = candidate.client;
  const highlights: RoleFitHighlight[] = [];

  const roleBullets: string[] = [];
  if (years && years > 0) {
    roleBullets.push(`${years}+ years of relevant experience in ${role}-related functions`);
  } else {
    roleBullets.push(`Applied for ${role} position with ${client}`);
  }
  roleBullets.push(`Currently based in ${location}, matching work location requirements`);
  if (candidate.primaryLanguage) {
    const langNote = candidate.secondaryLanguage
      ? `Fluent in ${candidate.primaryLanguage} and ${candidate.secondaryLanguage}`
      : `Primary language: ${candidate.primaryLanguage}`;
    roleBullets.push(langNote);
  }
  highlights.push({ title: `${role} Role Alignment`, bullets: roleBullets });

  const skills = getSkillsForCandidate(candidate);
  if (skills.length > 0) {
    const skillBullets: string[] = [];
    const topSkills = skills.slice(0, 3);
    skillBullets.push(`Key competencies: ${topSkills.join(', ')}`);
    if (candidate.currentJobTitle) {
      skillBullets.push(`Currently serving as ${candidate.currentJobTitle}${candidate.currentCompany ? ` at ${candidate.currentCompany}` : ''}`);
    }
    if (candidate.educationLevel) {
      skillBullets.push(`Education: ${candidate.educationLevel}`);
    }
    highlights.push({ title: 'Skills & Qualifications', bullets: skillBullets });
  }

  const readinessBullets: string[] = [];
  if (candidate.documentStatus === 'Completed') {
    readinessBullets.push('All required documents submitted and verified');
  } else if (candidate.documentStatus?.includes('Pending')) {
    readinessBullets.push(`Document status: ${candidate.documentStatus} — follow-up required`);
  }
  if (candidate.targetHireDate) {
    readinessBullets.push(`Target hire date: ${candidate.targetHireDate}`);
  }
  readinessBullets.push(`Current pipeline stage: ${candidate.status}`);
  highlights.push({ title: 'Process Readiness', bullets: readinessBullets });

  return highlights;
}

function generateSkillsEvidence(candidate: Candidate): SkillEvidence[] {
  const skills = getSkillsForCandidate(candidate);
  return skills.map((skill, idx) => {
    const { evidence, source } = getEvidenceForSkill(skill, idx);
    return {
      skill,
      evidence,
      source,
      ref: source === 'Resume' ? 'resume_uploaded' : undefined,
    };
  });
}

function generateRisks(candidate: Candidate): RiskFlag[] {
  const risks: RiskFlag[] = [];

  if (!candidate.expectedSalary) {
    risks.push({
      risk: 'No salary expectation provided',
      severity: 'LOW',
      rationale: 'Candidate has not indicated expected compensation, which may delay offer negotiations.',
      suggestion: 'Request salary expectations during next interaction or screening call.',
    });
  }

  if (!candidate.educationLevel) {
    risks.push({
      risk: 'Education level not recorded',
      severity: 'LOW',
      rationale: 'Education background is missing from the candidate profile, may be required for compliance.',
      suggestion: 'Ask candidate to provide education details or verify from submitted documents.',
    });
  }

  if (candidate.documentStatus && candidate.documentStatus.includes('Pending')) {
    const pendingCount = candidate.documentStatus.match(/\d+/)?.[0] || 'some';
    risks.push({
      risk: 'Missing required documents',
      severity: 'MEDIUM',
      rationale: `${pendingCount} document(s) are still pending submission, which may block progression to next stage.`,
      suggestion: 'Send document reminder to candidate and set a follow-up deadline.',
    });
  }

  if (
    (candidate.status === 'Prescreening' || candidate.status === 'Preoffer Docs') &&
    !candidate.verbalOfferData
  ) {
    risks.push({
      risk: 'No interview feedback recorded',
      severity: 'MEDIUM',
      rationale: 'Candidate is in early pipeline stages without documented interview or screening feedback.',
      suggestion: 'Complete screening assessment and record feedback before advancing candidate.',
    });
  }

  if (!candidate.targetHireDate) {
    risks.push({
      risk: 'No target hire date set',
      severity: 'LOW',
      rationale: 'Without a target hire date, pipeline tracking and SLA compliance may be affected.',
      suggestion: 'Coordinate with hiring manager to establish a target hire date.',
    });
  }

  if (!candidate.phone) {
    risks.push({
      risk: 'No phone number on file',
      severity: 'LOW',
      rationale: 'Primary contact phone is missing, limiting communication channels.',
      suggestion: 'Request phone number from candidate via email.',
    });
  }

  if (candidate.status === 'Rejected / Withdraw') {
    risks.push({
      risk: 'Candidate rejected or withdrawn',
      severity: 'HIGH',
      rationale: candidate.rejectionReason
        ? `Candidate was rejected/withdrew: ${candidate.rejectionReason}`
        : 'Candidate has exited the pipeline. No further action unless reactivation is considered.',
      suggestion: 'Archive candidate record or flag for future talent pool consideration.',
    });
  }

  if (candidate.status === 'Background Check') {
    risks.push({
      risk: 'Background check in progress',
      severity: 'MEDIUM',
      rationale: 'Background verification is pending. Any adverse findings may impact hiring decision.',
      suggestion: 'Monitor background check status and prepare contingency plan.',
    });
  }

  if (candidate.noticePeriod && parseInt(candidate.noticePeriod) > 30) {
    risks.push({
      risk: 'Extended notice period',
      severity: 'MEDIUM',
      rationale: `Candidate has a ${candidate.noticePeriod}-day notice period which may delay start date.`,
      suggestion: 'Discuss potential early release with candidate and adjust target hire date.',
    });
  }

  return risks;
}

function generateExperienceSnapshot(candidate: Candidate): { yearsApprox?: number; lastRole?: string; lastEmployer?: string; location?: string; languages?: string[] } {
  const languages: string[] = [];
  if (candidate.primaryLanguage) languages.push(candidate.primaryLanguage);
  if (candidate.secondaryLanguage) languages.push(candidate.secondaryLanguage);

  return {
    yearsApprox: candidate.yearsOfExperience ? parseInt(candidate.yearsOfExperience) : undefined,
    lastRole: candidate.currentJobTitle || undefined,
    lastEmployer: candidate.currentCompany || undefined,
    location: candidate.workLocation || candidate.location || undefined,
    languages: languages.length > 0 ? languages : undefined,
  };
}

function generateMissingInfo(candidate: Candidate): string[] {
  const missing: string[] = [];

  if (!candidate.expectedSalary) missing.push('Expected salary');
  if (!candidate.educationLevel) missing.push('Education level');
  if (!candidate.yearsOfExperience) missing.push('Years of experience');
  if (!candidate.currentJobTitle) missing.push('Current job title');
  if (!candidate.currentCompany) missing.push('Current employer');
  if (!candidate.primaryLanguage) missing.push('Primary language');
  if (!candidate.dateOfBirth) missing.push('Date of birth');
  if (!candidate.gender) missing.push('Gender');
  if (!candidate.nationality) missing.push('Nationality');
  if (!candidate.addressLine1) missing.push('Home address');
  if (!candidate.skills || candidate.skills.length === 0) missing.push('Skills list');
  if (!candidate.source) missing.push('Recruitment source');
  if (!candidate.recruiter) missing.push('Assigned recruiter');
  if (!candidate.positionApplied) missing.push('Position applied for');

  return missing;
}

function generateTimeline(candidate: Candidate): BriefTimelineEntry[] {
  const timeline: BriefTimelineEntry[] = [];
  const statusIndex = STATUS_ORDER.indexOf(candidate.status);
  const stagesReached = statusIndex >= 0 ? statusIndex + 1 : 1;

  const applicationDate = candidate.applicationDate || candidate.appliedDate;
  let baseDaysAgo = stagesReached * 7 + 14;

  if (applicationDate) {
    const appDate = new Date(applicationDate);
    const now = new Date();
    baseDaysAgo = Math.floor((now.getTime() - appDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  timeline.push({
    date: formatDateOffset(baseDaysAgo),
    event: 'Application submitted',
    actor: 'Candidate',
    details: `Applied for ${candidate.positionApplied || 'Agent'} position via ${candidate.source || 'online portal'}`,
  });

  if (baseDaysAgo > 3) {
    timeline.push({
      date: formatDateOffset(baseDaysAgo - 2),
      event: 'Resume reviewed',
      actor: 'Recruiter',
      details: `Initial resume screening completed by ${candidate.requisitionOwner || 'recruiter'}`,
    });
  }

  const statusEvents: Record<string, { event: string; actor: 'Recruiter' | 'System' | 'Candidate'; details: string }> = {
    'Prescreening': {
      event: 'Moved to Prescreening',
      actor: 'Recruiter',
      details: 'Candidate entered prescreening phase for initial evaluation',
    },
    'Preoffer Docs': {
      event: 'Moved to Preoffer Docs',
      actor: 'Recruiter',
      details: 'Pre-offer documentation requested from candidate',
    },
    'Verbal Offer': {
      event: 'Verbal offer extended',
      actor: 'Recruiter',
      details: `Verbal offer communicated for ${candidate.positionApplied || 'Agent'} role`,
    },
    'Offer (Legal)': {
      event: 'Legal offer initiated',
      actor: 'Recruiter',
      details: 'Formal offer letter generated and sent for approval',
    },
    'Background Check': {
      event: 'Background check initiated',
      actor: 'System',
      details: 'Background verification process started with third-party provider',
    },
    'PreHire Validation': {
      event: 'PreHire validation started',
      actor: 'System',
      details: 'Final pre-hire validation checks in progress',
    },
    'Ready for Hire': {
      event: 'Cleared for hire',
      actor: 'System',
      details: 'All validations completed; candidate is ready for hire',
    },
    'New Hire': {
      event: 'Hired — onboarding initiated',
      actor: 'Recruiter',
      details: `New hire onboarding started for ${candidate.client} account`,
    },
    'Rejected / Withdraw': {
      event: 'Candidate rejected / withdrawn',
      actor: 'Recruiter',
      details: candidate.rejectionReason || 'Candidate exited the pipeline',
    },
  };

  const stagesProcessed = STATUS_ORDER.slice(0, stagesReached);
  stagesProcessed.forEach((stage, idx) => {
    const stageEvent = statusEvents[stage];
    if (stageEvent) {
      const daysAgo = Math.max(baseDaysAgo - ((idx + 1) * 5 + 3), 1);
      timeline.push({
        date: formatDateOffset(daysAgo),
        event: stageEvent.event,
        actor: stageEvent.actor,
        details: stageEvent.details,
      });
    }
  });

  if (candidate.documentStatus?.includes('Pending')) {
    timeline.push({
      date: formatDateOffset(Math.max(baseDaysAgo - 10, 2)),
      event: 'Documents requested',
      actor: 'System',
      details: `Pending documents: ${candidate.documentStatus}`,
    });
  }

  timeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return timeline;
}

function generateNextActions(candidate: Candidate, missingInfo: string[]): string[] {
  const actions: string[] = [];

  switch (candidate.status) {
    case 'Prescreening':
      actions.push('Schedule initial screening interview');
      actions.push('Review submitted resume and application');
      if (candidate.documentStatus?.includes('Pending')) {
        actions.push('Follow up on pending prescreening documents');
      }
      break;
    case 'Preoffer Docs':
      actions.push('Request missing pre-offer documents from candidate');
      actions.push('Send pre-offer document package');
      actions.push('Verify submitted documents for completeness');
      break;
    case 'Verbal Offer':
      actions.push('Generate verbal offer letter');
      actions.push('Schedule offer discussion with candidate');
      actions.push('Confirm compensation package with hiring manager');
      break;
    case 'Offer (Legal)':
      actions.push('Create formal legal offer letter');
      actions.push('Send offer for manager approval');
      actions.push('Track offer acceptance deadline');
      break;
    case 'Background Check':
      actions.push('Monitor background check progress');
      actions.push('Follow up with verification provider if delayed');
      actions.push('Prepare conditional offer pending clearance');
      break;
    case 'PreHire Validation':
      actions.push('Complete final pre-hire validation checklist');
      actions.push('Verify all compliance requirements are met');
      actions.push('Coordinate start date with hiring manager');
      break;
    case 'Ready for Hire':
      actions.push('Initiate onboarding workflow');
      actions.push('Send welcome package and first-day instructions');
      actions.push('Set up system access and equipment');
      break;
    case 'New Hire':
      actions.push('Confirm onboarding completion');
      actions.push('Schedule 30-day check-in with hiring manager');
      actions.push('Ensure all payroll and benefits enrollment is complete');
      break;
    case 'Rejected / Withdraw':
      actions.push('Archive candidate record');
      actions.push('Send candidate closure communication');
      actions.push('Consider for future talent pool if applicable');
      break;
    default:
      actions.push('Review candidate status and determine next step');
      break;
  }

  if (missingInfo.length > 0) {
    actions.push('Update candidate profile with missing information');
  }

  return actions;
}

class CandidateBriefService {
  private briefs: Map<string, CandidateBrief> = new Map();
  private versionCounter: Map<string, number> = new Map();

  async generateCandidateBrief(candidate: Candidate): Promise<CandidateBrief> {
    const delay = 800 + Math.random() * 700;
    await new Promise(resolve => setTimeout(resolve, delay));

    const hash = candidateSnapshotHash(candidate);
    const version = (this.versionCounter.get(candidate.candidateId) || 0) + 1;
    this.versionCounter.set(candidate.candidateId, version);

    const missingInfo = generateMissingInfo(candidate);

    const role = candidate.positionApplied || 'Agent';
    const yearsStr = candidate.yearsOfExperience ? `${candidate.yearsOfExperience}+ yrs exp` : '';
    const locationStr = candidate.workLocation || '';
    const headlineParts = [
      candidate.fullName,
      `${role} candidate for ${candidate.client}`,
      yearsStr,
      locationStr,
      `Stage: ${candidate.status}`,
    ].filter(Boolean);
    const headline = headlineParts.join(' · ');

    const content: CandidateBriefContent = {
      headline,
      roleFitHighlights: generateHighlights(candidate),
      keySkillsEvidence: generateSkillsEvidence(candidate),
      risksAndFlags: generateRisks(candidate),
      experienceSnapshot: generateExperienceSnapshot(candidate),
      missingInfo,
      interactionTimeline: generateTimeline(candidate),
      recommendedNextActions: generateNextActions(candidate, missingInfo),
    };

    const brief: CandidateBrief = {
      id: `brief-${candidate.candidateId}-v${version}`,
      candidateId: candidate.candidateId,
      version,
      generatedAt: new Date().toISOString(),
      generatedBy: 'system-mock',
      sourceSnapshotHash: hash,
      content,
      status: 'READY',
    };

    this.briefs.set(candidate.candidateId, brief);
    return brief;
  }

  getBrief(candidateId: string): CandidateBrief | undefined {
    return this.briefs.get(candidateId);
  }

  isBriefStale(candidateId: string, candidate: Candidate): boolean {
    const existing = this.briefs.get(candidateId);
    if (!existing) return true;
    return existing.sourceSnapshotHash !== candidateSnapshotHash(candidate);
  }

  clearBrief(candidateId: string): void {
    this.briefs.delete(candidateId);
    this.versionCounter.delete(candidateId);
  }
}

export const candidateBriefService = new CandidateBriefService();
