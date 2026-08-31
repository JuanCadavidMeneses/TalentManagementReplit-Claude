import {
  pgTable,
  text,
  boolean,
  timestamp,
  json,
  jsonb,
  integer,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const requisitions = pgTable(
  'requisitions',
  {
    id: text('id').primaryKey(),
    requisitionId: text('requisition_id').notNull().unique(),
    client: text('client'),
    jobTitle: text('job_title').notNull(),
    hiringManager: text('hiring_manager'),
    requisitionOwner: text('requisition_owner'),
    location: text('location'),
    numberOfOpenings: text('number_of_openings').notNull(),
    candidates: text('candidates').default('0'),
    hired: text('hired').default('0'),
    posting: text('posting').default('E'),
    postingStatus: text('posting_status').notNull().default('Not Posted'),
    status: text('status').notNull().default('Open'),

    requisitionType: text('requisition_type'),
    employeeClass: text('employee_class'),
    laborCategory: text('labor_category'),
    legalEntity: text('legal_entity'),
    vertical: text('vertical'),
    profitCenter: text('profit_center'),
    functionalArea: text('functional_area'),
    functionalSubArea: text('functional_sub_area'),
    costCenter: text('cost_center'),
    targetHireDate: text('target_hire_date'),
    targetedSalary: text('targeted_salary'),
    workInOffice: text('work_in_office'),
    isHybrid: text('is_hybrid'),
    onsiteAtLocation: text('onsite_at_location'),
    byod: text('byod'),
    workShift: text('work_shift'),
    trainer: text('trainer'),
    languageRequirements: text('language_requirements'),
    competencyIndicator: text('competency_indicator'),
    minimumSalary: text('minimum_salary'),
    midPointSalary: text('mid_point_salary'),
    maximumSalary: text('maximum_salary'),

    hiringManagerTeam: text('hiring_manager_team'),
    primaryRecruiter: text('primary_recruiter'),
    recruitingTeam: text('recruiting_team'),
    primaryCoordinator: text('primary_coordinator'),
    coordinatorTeam: text('coordinator_team'),
    tier: text('tier'),
    finalApprovalDate: text('final_approval_date'),
    closeDate: text('close_date'),
    lastUpdatedDate: text('last_updated_date'),
    isEmailNeeded: text('is_email_needed'),
    isTrainingInOffice: text('is_training_in_office'),
    willHaveDirectReports: text('will_have_direct_reports'),
    relocationAssistance: text('relocation_assistance'),
    immigrationAssistance: text('immigration_assistance'),
    travelRequired: text('travel_required'),
    isCallPhoneNeeded: text('is_call_phone_needed'),
    isLaptopNeeded: text('is_laptop_needed'),
    isOpsInterviewRequired: text('is_ops_interview_required'),
    trainingStartDate: text('training_start_date'),
    trainingEndDate: text('training_end_date'),
    programRequiresNesting: text('program_requires_nesting'),
    nestingStartDate: text('nesting_start_date'),
    nestingEndDate: text('nesting_end_date'),

    comments: json('comments'),
    approvals: json('approvals'),
    approvalInteractions: jsonb('approval_interactions').$type<Array<{
      user: string;
      comment?: string | null;
      action: 'Reassigned';
      date: string;
    }>>().default([]),
    jobPostingHeader: text('job_posting_header'),
    jobPostingDescription: text('job_posting_description'),
    jobPostingContent: text('job_posting_content'),

    department: text('department'),
    region: text('region'),
    workLocation: text('work_location'),
    employmentType: text('employment_type'),
    targetStartDate: text('target_start_date'),
    salaryRangeMin: text('salary_range_min'),
    salaryRangeMax: text('salary_range_max'),
    currency: text('currency').default('USD'),
    jobDescription: text('job_description'),
    requiredSkills: json('required_skills'),
    preferredSkills: json('preferred_skills'),
    trainingRequired: boolean('training_required').default(false),
    trainingDuration: text('training_duration'),
    equipmentNeeded: boolean('equipment_needed').default(false),
    equipmentList: text('equipment_list'),
    travelPercentage: text('travel_percentage'),
    currentApprover: text('current_approver'),
    approvalHistory: json('approval_history'),
    createdBy: text('created_by'),
    createdDate: text('created_date'),

    requisitionCategory: text('requisition_category').default('Agent/Hourly'),

    isConfidential: boolean('is_confidential').default(false),
    confidentialLevel: text('confidential_level'),
    confidentialLink: text('confidential_link'),
    confidentialLinkId: text('confidential_link_id'),
    priority: text('priority'),
    notes: text('notes'),
    jobPostingLinkId: text('job_posting_link_id'),
    jobPostingCity: text('job_posting_city'),
    jobPostingState: text('job_posting_state'),
    jobPostingCountry: text('job_posting_country'),
    jobPostingType: text('job_posting_type'),
    jobPostingStartDate: text('job_posting_start_date'),
    jobPostingEndDate: text('job_posting_end_date'),
    internalPostingStartDate: text('internal_posting_start_date'),
    internalPostingEndDate: text('internal_posting_end_date'),
    externalPostingStartDate: text('external_posting_start_date'),
    externalPostingEndDate: text('external_posting_end_date'),
    jobPostingHistory: jsonb('job_posting_history').$type<Array<{
      action: 'posted' | 'reposted' | 'removed';
      postingType: string;
      internalStartDate?: string | null;
      internalEndDate?: string | null;
      externalStartDate?: string | null;
      externalEndDate?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      timestamp: string;
      actor?: string | null;
    }>>().default([]),

    hasBothPostingTypes: boolean('has_both_posting_types').default(false),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('requisitions_status_idx').on(table.status),
    index('requisitions_posting_status_idx').on(table.postingStatus),
    index('requisitions_job_posting_link_id_idx').on(table.jobPostingLinkId),
    index('requisitions_deleted_at_idx').on(table.deletedAt),
  ],
);

export type RequisitionDB = typeof requisitions.$inferSelect;
export type NewRequisitionDB = typeof requisitions.$inferInsert;

export const candidates = pgTable(
  'candidates',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    fullName: text('full_name').notNull(),
    candidateId: text('candidate_id').notNull().unique(),
    requisitionId: text('requisition_id')
      .references(() => requisitions.requisitionId, { onDelete: 'restrict', onUpdate: 'cascade' }),
    applicationId: text('application_id').notNull(),
    applicationDate: text('application_date').notNull(),
    requisitionOwner: text('requisition_owner').notNull(),
    hiringManager: text('hiring_manager').notNull(),
    client: text('client').notNull(),
    workLocation: text('work_location').notNull(),
    targetHireDate: text('target_hire_date').notNull(),
    status: text('status').notNull(),
    subStatus: text('sub_status').notNull(),
    documentStatus: text('document_status').notNull(),
    salaryData: json('salary_data'),
    verbalOfferData: json('verbal_offer_data'),
    yearsOfExperience: text('years_of_experience'),
    positionApplied: text('position_applied'),
    functionalArea: text('functional_area'),
    salaryExpectation: text('salary_expectation'),
    location: text('location'),
    geoRegion: text('geo_region'),

    firstName: text('first_name'),
    middleName: text('middle_name'),
    lastName: text('last_name'),
    secondaryPhone: text('secondary_phone'),
    preferredContactMethod: text('preferred_contact_method'),
    countryOfResidence: text('country_of_residence'),
    addressLine1: text('address_line_1'),
    addressLine2: text('address_line_2'),
    addressLine3: text('address_line_3'),
    city: text('city'),
    state: text('state'),
    postalCode: text('postal_code'),
    educationLevel: text('education_level'),
    currentSalary: text('current_salary'),
    expectedSalary: text('expected_salary'),
    noticePeriod: text('notice_period'),
    priority: text('priority'),
    skills: json('skills'),
    jobOpening: text('job_opening'),
    appliedDate: text('applied_date'),
    currentJobTitle: text('current_job_title'),
    currentCompany: text('current_company'),
    department: text('department'),
    source: text('source'),
    recruiter: text('recruiter'),

    legalFirstName: text('legal_first_name'),
    legalMiddleName: text('legal_middle_name'),
    legalLastName: text('legal_last_name'),
    salutation: text('salutation'),
    suffix: text('suffix'),
    gender: text('gender'),
    maritalStatus: text('marital_status'),
    primaryLanguage: text('primary_language'),
    secondaryLanguage: text('secondary_language'),
    dateOfBirth: text('date_of_birth'),
    countryOfBirth: text('country_of_birth'),
    nationality: text('nationality'),
    nationalIdCountry: text('national_id_country'),
    nationalId: text('national_id'),
    pagibigNumber: text('pagibig_number'),
    philhealthNumber: text('philhealth_number'),
    tinNumber: text('tin_number'),
    sssNumber: text('sss_number'),
    homeCountry: text('home_country'),
    homeStreet: text('home_street'),
    homeDepartment: text('home_department'),
    homeCity: text('home_city'),
    homePostalCode: text('home_postal_code'),
    emergencyContacts: json('emergency_contacts'),

    candidateType: text('candidate_type'),
    isConfidential: boolean('is_confidential').default(false),
    hireType: text('hire_type'),
    preferredName: text('preferred_name'),
    rejectionReason: text('rejection_reason'),
    rejectionCategory: text('rejection_category'),
    withdrawnDate: text('withdrawn_date'),
    profilePhoto: text('profile_photo'),
    interviewData: json('interview_data'),

    domainId: text('domain_id').unique(),
    vendor: text('vendor'),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('candidates_requisition_id_idx').on(table.requisitionId),
    index('candidates_status_idx').on(table.status),
    index('candidates_sub_status_idx').on(table.subStatus),
    index('candidates_current_job_title_idx').on(table.currentJobTitle),
    index('candidates_deleted_at_idx').on(table.deletedAt),
  ],
);

export type CandidateDB = typeof candidates.$inferSelect;
export type NewCandidateDB = typeof candidates.$inferInsert;

export const candidateTimeline = pgTable(
  'candidate_timeline',
  {
    id: text('id').primaryKey(),
    candidateId: text('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    fromValue: text('from_value'),
    toValue: text('to_value'),
    fieldName: text('field_name'),
    notes: text('notes'),
    performedBy: text('performed_by').notNull(),
    performedByRole: text('performed_by_role'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('candidate_timeline_candidate_id_idx').on(table.candidateId),
    index('candidate_timeline_created_at_idx').on(table.createdAt),
  ],
);

export type CandidateTimelineDB = typeof candidateTimeline.$inferSelect;
export type NewCandidateTimelineDB = typeof candidateTimeline.$inferInsert;

export const candidateDocuments = pgTable(
  'candidate_documents',
  {
    id: text('id').primaryKey(),
    candidateId: text('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    documentType: text('document_type').notNull(),
    fileName: text('file_name').notNull(),
    filePath: text('file_path'),
    status: text('status').notNull().default('uploaded'),
    verificationStatus: text('verification_status').default('unverified'),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
    mandatory: boolean('mandatory').notNull().default(false),
    metadata: json('metadata'),
    signatureData: text('signature_data'),
    signedBy: text('signed_by'),
    signedDate: timestamp('signed_date'),
    category: text('category').default('general'),
    displayName: text('display_name'),
  },
  (table) => [index('candidate_documents_candidate_id_idx').on(table.candidateId)],
);

export type CandidateDocumentDB = typeof candidateDocuments.$inferSelect;
export type NewCandidateDocumentDB = typeof candidateDocuments.$inferInsert;

export const candidateOffers = pgTable(
  'candidate_offers',
  {
    id: text('id').primaryKey(),
    candidateId: text('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    offerType: text('offer_type').notNull(),
    jobTitle: text('job_title').notNull(),
    salary: text('salary'),
    templateId: text('template_id'),
    recruiter: text('recruiter').default('Grace Garay'),
    fileName: text('file_name').notNull(),
    filePath: text('file_path'),
    htmlContent: text('html_content'),
    status: text('status').notNull().default('pending'),
    signatureData: text('signature_data'),
    sentDate: timestamp('sent_date'),
    acceptedDate: timestamp('accepted_date'),
    rejectedDate: timestamp('rejected_date'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    metadata: json('metadata'),
  },
  (table) => [index('candidate_offers_candidate_id_idx').on(table.candidateId)],
);

export type CandidateOfferDB = typeof candidateOffers.$inferSelect;
export type NewCandidateOfferDB = typeof candidateOffers.$inferInsert;

export const candidateCommunications = pgTable(
  'candidate_communications',
  {
    id: text('id').primaryKey(),
    candidateId: text('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    content: text('content'),
    sentAt: timestamp('sent_at').notNull().defaultNow(),
    metadata: json('metadata'),
  },
  (table) => [index('candidate_communications_candidate_id_idx').on(table.candidateId)],
);

export type CandidateCommunicationDB = typeof candidateCommunications.$inferSelect;
export type NewCandidateCommunicationDB = typeof candidateCommunications.$inferInsert;

export const candidateTasks = pgTable(
  'candidate_tasks',
  {
    id: text('id').primaryKey(),
    candidateId: text('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    status: text('status').notNull().default('pending'),
    priority: text('priority').default('normal'),
    completed: boolean('completed').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    completedAt: timestamp('completed_at'),
    metadata: json('metadata'),
  },
  (table) => [index('candidate_tasks_candidate_id_idx').on(table.candidateId)],
);

export type CandidateTaskDB = typeof candidateTasks.$inferSelect;
export type NewCandidateTaskDB = typeof candidateTasks.$inferInsert;

export const jobPostings = pgTable(
  'job_postings',
  {
    id: text('id').primaryKey(),
    requisitionId: text('requisition_id')
      .notNull()
      .references(() => requisitions.id, { onDelete: 'cascade' }),
    jobPostingLinkId: text('job_posting_link_id'),
    postingTitle: text('posting_title'),
    positionType: text('position_type'),
    postingType: text('posting_type'),
    city: text('city'),
    state: text('state'),
    country: text('country'),
    startDate: text('start_date'),
    endDate: text('end_date'),
    internalStartDate: text('internal_start_date'),
    internalEndDate: text('internal_end_date'),
    externalStartDate: text('external_start_date'),
    externalEndDate: text('external_end_date'),
    isRemote: boolean('is_remote').default(false),
    content: text('content'),
    status: text('status').default('Draft'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('job_postings_requisition_id_idx').on(table.requisitionId),
    index('job_postings_deleted_at_idx').on(table.deletedAt),
  ],
);

export type JobPostingDB = typeof jobPostings.$inferSelect;
export type NewJobPostingDB = typeof jobPostings.$inferInsert;

export const foundationObjects = pgTable(
  'foundation_objects',
  {
    id: text('id').primaryKey(),
    objectType: text('object_type').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    parentCode: text('parent_code'),
    parentType: text('parent_type'),
    metadata: jsonb('metadata'),
    effectiveDate: text('effective_date'),
    endDate: text('end_date'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('foundation_objects_object_type_idx').on(table.objectType),
    index('foundation_objects_object_type_parent_code_idx').on(
      table.objectType,
      table.parentCode,
    ),
    uniqueIndex('foundation_objects_type_code_uq').on(table.objectType, table.code),
  ],
);

export type FoundationObjectDB = typeof foundationObjects.$inferSelect;
export type NewFoundationObjectDB = typeof foundationObjects.$inferInsert;

export const letterTemplates = pgTable(
  'letter_templates',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    country: text('country').notNull().default('All'),
    letterType: text('letter_type').notNull().default('Verbal Offer'),
    status: text('status').notNull().default('Active'),
    requiresSignature: boolean('requires_signature').notNull().default(false),
    content: text('content'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('letter_templates_status_idx').on(table.status),
    index('letter_templates_deleted_at_idx').on(table.deletedAt),
  ],
);

export type LetterTemplateDB = typeof letterTemplates.$inferSelect;
export type NewLetterTemplateDB = typeof letterTemplates.$inferInsert;

export const emailTemplates = pgTable(
  'email_templates',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    event: text('event').notNull(),
    recipient: text('recipient').notNull(),
    // Scope: 'All' means the template applies to every GEO / work location.
    geo: text('geo').notNull().default('All'),
    workLocation: text('work_location').notNull().default('All'),
    subject: text('subject').notNull().default(''),
    content: text('content'),
    status: text('status').notNull().default('Draft'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('email_templates_event_idx').on(table.event),
    index('email_templates_recipient_idx').on(table.recipient),
    index('email_templates_geo_idx').on(table.geo),
    index('email_templates_work_location_idx').on(table.workLocation),
    index('email_templates_status_idx').on(table.status),
    index('email_templates_deleted_at_idx').on(table.deletedAt),
  ],
);

export type EmailTemplateDB = typeof emailTemplates.$inferSelect;
export type NewEmailTemplateDB = typeof emailTemplates.$inferInsert;

export const salaryCalculatorConfig = pgTable(
  'salary_calculator_config',
  {
    id: text('id').primaryKey(),
    geoCode: text('geo_code').notNull(),
    engineType: text('engine_type').notNull(),
    config: jsonb('config').notNull(),
    updatedBy: text('updated_by'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('salary_calculator_config_geo_code_uq').on(table.geoCode)],
);

export type SalaryCalculatorConfigDB = typeof salaryCalculatorConfig.$inferSelect;
export type NewSalaryCalculatorConfigDB = typeof salaryCalculatorConfig.$inferInsert;

export const offerApprovals = pgTable(
  'offer_approvals',
  {
    id: text('id').primaryKey(),
    offerId: text('offer_id').notNull().unique(),
    applicantName: text('applicant_name').notNull(),
    jobTitle: text('job_title').notNull(),
    requestType: text('request_type').notNull().default('Offer Approval'),
    template: text('template'),
    targetedSalary: text('targeted_salary'),
    currency: text('currency').notNull().default('PHP'),
    payFrequency: text('pay_frequency'),
    letterPayFrequency: text('letter_pay_frequency'),
    outsideBand: boolean('outside_band').notNull().default(false),
    initiated: text('initiated'),
    targetHire: text('target_hire'),
    offerCreationDate: text('offer_creation_date'),
    offerExpiryDate: text('offer_expiry_date'),
    isRehire: boolean('is_rehire').notNull().default(false),
    hiringManager: text('hiring_manager'),
    createdBy: text('created_by'),
    recruiter: text('recruiter'),
    requisitionId: text('requisition_id'),
    location: text('location'),
    profitCenter: text('profit_center'),
    costCenter: text('cost_center'),
    tier: text('tier'),
    approvalStatus: text('approval_status').notNull().default('Pending'),
    pendingHours: integer('pending_hours').notNull().default(0),
    chain: jsonb('chain').notNull(),
    comp: jsonb('comp'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('offer_approvals_status_idx').on(table.approvalStatus),
    index('offer_approvals_request_type_idx').on(table.requestType),
    index('offer_approvals_deleted_at_idx').on(table.deletedAt),
  ],
);

export type OfferApprovalDB = typeof offerApprovals.$inferSelect;
export type NewOfferApprovalDB = typeof offerApprovals.$inferInsert;

export const recruitmentRoles = pgTable(
  'recruitment_roles',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    effectiveDate: text('effective_date').notNull(),
    endDate: text('end_date'),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('recruitment_roles_name_idx').on(table.name),
    index('recruitment_roles_effective_date_idx').on(table.effectiveDate),
  ],
);

export type RecruitmentRoleDB = typeof recruitmentRoles.$inferSelect;
export type NewRecruitmentRoleDB = typeof recruitmentRoles.$inferInsert;

export const roleUsers = pgTable(
  'role_users',
  {
    id: text('id').primaryKey(),
    roleId: text('role_id').notNull().references(() => recruitmentRoles.id, { onDelete: 'cascade' }),
    domainId: text('domain_id').notNull(),
    jobTitle: text('job_title'),
    workLocation: text('work_location'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('role_users_role_id_idx').on(table.roleId),
    index('role_users_domain_id_idx').on(table.domainId),
    uniqueIndex('role_users_role_domain_uq').on(table.roleId, table.domainId),
  ],
);

export type RoleUserDB = typeof roleUsers.$inferSelect;
export type NewRoleUserDB = typeof roleUsers.$inferInsert;
