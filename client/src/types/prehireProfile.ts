export interface PrehireProfile {
  prehireStatus: string;
  prehireSubStatus: string;
  prescreenInterviewCompleted: string;
  prescreenInterviewDate: string;
  finalInterviewResult: string;
  finalInterviewComplete: string;
  finalInterviewDate: string;
  applicationSigned: string;
  applicationSignedDate: string;
  offerSentDate: string;
  offerResponseDate: string;
  offerResponse: string;
  backgroundCheckCompleted: string;
  backgroundCheckDate: string;
  backgroundCheckResult: string;
  preOnboardingCompleted: string;
  preOnboardingCompletedDate: string;
  targetHireDate: string;
  departmentCode: string;
  mostRecentPrehireValidationCompletedBy: string;
  mostRecentPrehireValidationCompletedDate: string;
  mostRecentNoShowActionBy: string;
  mostRecentNoShowDate: string;

  org: {
    jobReqId: string;
    country: string;
    legalEntity: string;
    workLocation: string;
    functionalArea: string;
    functionalSubArea: string;
    vertical: string;
    profitCenter: string;
    opContactCenter: string;
    client: string;
    deptCode: string;
    costCenter: string;
    supervisorManager: string;
  };

  job: {
    hireDate: string;
    event: string;
    eventReason: string;
    jobTitle: string;
    localJobTitle: string;
    payGrade: string;
    standardWeeklyWorkHours: string;
    iqorFTE: string;
    isFulltimeEmployee: boolean;
    employeeClass: string;
    targetEndDateSeasonalTemp: string;
    probationaryPeriodEndDate: string;
    employeeNoticePeriod: string;
    workMode: string;
    willBeHybrid: string;
    ableToBeOnsite: string;
    isEmailNeeded: boolean;
    byod: string;
    competencyIndicator: string;
    loadingOneSelf: string;
    trainer: string;
  };

  progression: {
    trainingStartDate: string;
    trainingEndDate: string;
    nestingStartDate: string;
    nestingEndDate: string;
  };

  employmentDates: {
    originalHireDate: string;
    acquisitionDate: string;
  };

  compensation: {
    payGroup: string;
    recurringPay: Array<{ payComponentCode: string; amount: string; frequency: string }>;
    nonRecurringPay: Array<{ payComponentCode: string; amount: string; payoutDate: string }>;
  };

  personal: {
    firstName: string;
    middleName: string;
    lastName: string;
    secondLastName: string;
    salutation: string;
    suffix: string;
    gender: string;
    maritalStatus: string;
    dateOfBirth: string;
    countryOfBirth: string;
    nationality: string;
    primaryLanguage: string;
    secondaryLanguage: string;
  };

  additionalPersonal: {
    placeOfBirthCityTown: string;
    mothersMaidenFirstName: string;
    mothersMaidenMiddleName: string;
    mothersMaidenLastName: string;
  };

  address: {
    houseNumber: string;
    streetVillageSubdivisionBarangay: string;
    cityMunicipality: string;
    province: string;
    zipCode: string;
  };

  nationalIds: {
    pagibigNumber: string;
    philhealthNumber: string;
    tin: string;
    sssNumber: string;
  };

  contact: {
    mobilePrimaryPhone: string;
    secondaryPhone: string;
    personalEmail: string;
  };

  emergencyContacts: Array<{
    name: string;
    relationship: string;
    personalEmail: string;
    primaryPhone: string;
  }>;

  onboardingDocuments: Array<{
    documentName: string;
    fileUrl: string;
    signed: string;
  }>;

  prehireValidationCompleted: boolean;
}

export const SEED_PREHIRE_PROFILES: Record<string, PrehireProfile> = {
  'CAND-005': {
    prehireStatus: 'PreHire Validation',
    prehireSubStatus: 'PreHire Validation Completed',
    prescreenInterviewCompleted: 'YES',
    prescreenInterviewDate: '01/10/2026',
    finalInterviewResult: 'Pass',
    finalInterviewComplete: 'YES',
    finalInterviewDate: '01/15/2026',
    applicationSigned: 'YES',
    applicationSignedDate: '01/16/2026',
    offerSentDate: '01/17/2026',
    offerResponseDate: '01/18/2026',
    offerResponse: 'Accepted',
    backgroundCheckCompleted: 'YES',
    backgroundCheckDate: '01/20/2026',
    backgroundCheckResult: 'Pass',
    preOnboardingCompleted: 'YES',
    preOnboardingCompletedDate: '01/22/2026',
    targetHireDate: '02/03/2026',
    departmentCode: 'OPS-PHL-5812',
    mostRecentPrehireValidationCompletedBy: 'maria.santos',
    mostRecentPrehireValidationCompletedDate: '01/25/2026',
    mostRecentNoShowActionBy: '',
    mostRecentNoShowDate: '',

    org: {
      jobReqId: '56042',
      country: 'PHL',
      legalEntity: 'RMS Collect Phils. Inc. (5812)',
      workLocation: 'Dasmarinas 02 (PHCV02)',
      functionalArea: 'Operations (OP01)',
      functionalSubArea: 'Collections',
      vertical: 'VT06',
      profitCenter: 'CREDITOCOL',
      opContactCenter: 'Dasmarinas CC',
      client: 'CREDIT ONE FINANCIAL',
      deptCode: 'OPS-PHL-5812',
      costCenter: 'PH051003',
      supervisorManager: 'ricardo.dela.cruz',
    },

    job: {
      hireDate: '02/03/2026',
      event: 'Hiring',
      eventReason: 'New Position',
      jobTitle: 'Collections Agent',
      localJobTitle: 'Ahente ng Koleksyon',
      payGrade: 'PHL-L1',
      standardWeeklyWorkHours: '48',
      iqorFTE: '1.0',
      isFulltimeEmployee: true,
      employeeClass: 'Employee',
      targetEndDateSeasonalTemp: '',
      probationaryPeriodEndDate: '08/03/2026',
      employeeNoticePeriod: '30 Days',
      workMode: 'Onsite',
      willBeHybrid: 'NO',
      ableToBeOnsite: 'YES',
      isEmailNeeded: true,
      byod: 'NO',
      competencyIndicator: 'Collections Tier 1',
      loadingOneSelf: 'NO',
      trainer: 'jennifer.adams',
    },

    progression: {
      trainingStartDate: '02/03/2026',
      trainingEndDate: '02/21/2026',
      nestingStartDate: '02/24/2026',
      nestingEndDate: '03/07/2026',
    },

    employmentDates: {
      originalHireDate: '02/03/2026',
      acquisitionDate: '',
    },

    compensation: {
      payGroup: 'PHL Semi-Monthly',
      recurringPay: [
        { payComponentCode: 'BASE_SALARY', amount: '18,500.00', frequency: 'Monthly' },
        { payComponentCode: 'RICE_SUBSIDY', amount: '2,000.00', frequency: 'Monthly' },
        { payComponentCode: 'CLOTHING_ALLOWANCE', amount: '500.00', frequency: 'Monthly' },
        { payComponentCode: 'COLA', amount: '500.00', frequency: 'Monthly' },
        { payComponentCode: 'TRANSPORTATION_ALLOWANCE', amount: '1,500.00', frequency: 'Monthly' },
      ],
      nonRecurringPay: [
        { payComponentCode: 'SIGNING_BONUS', amount: '5,000.00', payoutDate: '03/15/2026' },
        { payComponentCode: 'INTERNET_STIPEND', amount: '2,500.00', payoutDate: '02/15/2026' },
      ],
    },

    personal: {
      firstName: 'Juan',
      middleName: 'Alberto',
      lastName: 'Meneses',
      secondLastName: '',
      salutation: 'Mr.',
      suffix: '',
      gender: 'Male',
      maritalStatus: 'Single',
      dateOfBirth: '03/12/1997',
      countryOfBirth: 'Philippines',
      nationality: 'Filipino',
      primaryLanguage: 'Tagalog',
      secondaryLanguage: 'English',
    },

    additionalPersonal: {
      placeOfBirthCityTown: 'Santa Rosa, Laguna',
      mothersMaidenFirstName: 'Maria',
      mothersMaidenMiddleName: 'Lourdes',
      mothersMaidenLastName: 'Reyes',
    },

    address: {
      houseNumber: '45',
      streetVillageSubdivisionBarangay: 'Brgy. Balibago, Greenfields Subdivision',
      cityMunicipality: 'Santa Rosa',
      province: 'Laguna',
      zipCode: '4026',
    },

    nationalIds: {
      pagibigNumber: '1210-4567-8901',
      philhealthNumber: '01-234567890-1',
      tin: '234-567-890-000',
      sssNumber: '34-5678901-2',
    },

    contact: {
      mobilePrimaryPhone: '+63 917 123 4567',
      secondaryPhone: '+63 49 534 1234',
      personalEmail: 'juan.meneses@gmail.com',
    },

    emergencyContacts: [
      {
        name: 'Maria Lourdes Meneses',
        relationship: 'Mother',
        personalEmail: 'maria.meneses@gmail.com',
        primaryPhone: '+63 917 987 6543',
      },
      {
        name: 'Pedro Meneses',
        relationship: 'Father',
        personalEmail: 'pedro.meneses@gmail.com',
        primaryPhone: '+63 918 654 3210',
      },
    ],

    onboardingDocuments: [
      { documentName: 'BIR 2316', fileUrl: '/docs/cand005/bir2316.pdf', signed: 'YES' },
      { documentName: 'NBI Clearance', fileUrl: '/docs/cand005/nbi_clearance.pdf', signed: 'YES' },
      { documentName: 'SSS E1', fileUrl: '/docs/cand005/sss_e1.pdf', signed: 'YES' },
      { documentName: 'PhilHealth MDR', fileUrl: '/docs/cand005/philhealth_mdr.pdf', signed: 'NO' },
      { documentName: 'Pag-IBIG MDF', fileUrl: '/docs/cand005/pagibig_mdf.pdf', signed: 'NO' },
    ],

    prehireValidationCompleted: true,
  },

  'CAND-006': {
    prehireStatus: 'PreHire Validation',
    prehireSubStatus: 'PreHire Validation',
    prescreenInterviewCompleted: 'YES',
    prescreenInterviewDate: '01/12/2026',
    finalInterviewResult: 'Pass',
    finalInterviewComplete: 'YES',
    finalInterviewDate: '01/18/2026',
    applicationSigned: 'YES',
    applicationSignedDate: '01/19/2026',
    offerSentDate: '01/20/2026',
    offerResponseDate: '01/21/2026',
    offerResponse: 'Accepted',
    backgroundCheckCompleted: 'YES',
    backgroundCheckDate: '01/23/2026',
    backgroundCheckResult: 'Pass',
    preOnboardingCompleted: 'NO',
    preOnboardingCompletedDate: '',
    targetHireDate: '02/10/2026',
    departmentCode: 'OPS-PHL-5812',
    mostRecentPrehireValidationCompletedBy: '',
    mostRecentPrehireValidationCompletedDate: '',
    mostRecentNoShowActionBy: '',
    mostRecentNoShowDate: '',

    org: {
      jobReqId: '56055',
      country: 'PHL',
      legalEntity: 'RMS Collect Phils. Inc. (5812)',
      workLocation: 'Dasmarinas 01 (PHCV01)',
      functionalArea: 'Operations (OP01)',
      functionalSubArea: 'Customer Service',
      vertical: 'VT06',
      profitCenter: 'CREDITOCS',
      opContactCenter: 'Dasmarinas CC',
      client: 'CREDIT ONE FINANCIAL',
      deptCode: 'OPS-PHL-5812',
      costCenter: 'PH041023',
      supervisorManager: 'jennifer.adams',
    },

    job: {
      hireDate: '02/10/2026',
      event: 'Hiring',
      eventReason: 'New Position',
      jobTitle: 'Customer Service Representative',
      localJobTitle: 'Kinatawan ng Serbisyo sa Customer',
      payGrade: 'PHL-L1',
      standardWeeklyWorkHours: '48',
      iqorFTE: '1.0',
      isFulltimeEmployee: true,
      employeeClass: 'Employee',
      targetEndDateSeasonalTemp: '',
      probationaryPeriodEndDate: '08/10/2026',
      employeeNoticePeriod: '30 Days',
      workMode: 'Hybrid',
      willBeHybrid: 'YES',
      ableToBeOnsite: 'YES',
      isEmailNeeded: true,
      byod: 'YES',
      competencyIndicator: 'CS Tier 1',
      loadingOneSelf: 'NO',
      trainer: 'ricardo.dela.cruz',
    },

    progression: {
      trainingStartDate: '02/10/2026',
      trainingEndDate: '02/28/2026',
      nestingStartDate: '03/02/2026',
      nestingEndDate: '03/14/2026',
    },

    employmentDates: {
      originalHireDate: '02/10/2026',
      acquisitionDate: '',
    },

    compensation: {
      payGroup: 'PHL Semi-Monthly',
      recurringPay: [
        { payComponentCode: 'BASE_SALARY', amount: '18,500.00', frequency: 'Monthly' },
        { payComponentCode: 'RICE_SUBSIDY', amount: '2,000.00', frequency: 'Monthly' },
        { payComponentCode: 'CLOTHING_ALLOWANCE', amount: '500.00', frequency: 'Monthly' },
        { payComponentCode: 'COLA', amount: '500.00', frequency: 'Monthly' },
        { payComponentCode: 'TRANSPORTATION_ALLOWANCE', amount: '1,500.00', frequency: 'Monthly' },
      ],
      nonRecurringPay: [
        { payComponentCode: 'SIGNING_BONUS', amount: '5,000.00', payoutDate: '03/15/2026' },
        { payComponentCode: 'INTERNET_STIPEND', amount: '3,000.00', payoutDate: '02/28/2026' },
      ],
    },

    personal: {
      firstName: 'Ana',
      middleName: 'Marie',
      lastName: 'Garcia',
      secondLastName: '',
      salutation: 'Ms.',
      suffix: '',
      gender: 'Female',
      maritalStatus: 'Married',
      dateOfBirth: '07/25/1995',
      countryOfBirth: 'Philippines',
      nationality: 'Filipino',
      primaryLanguage: 'Tagalog',
      secondaryLanguage: 'English',
    },

    additionalPersonal: {
      placeOfBirthCityTown: 'Biñan, Laguna',
      mothersMaidenFirstName: 'Rosa',
      mothersMaidenMiddleName: 'Santos',
      mothersMaidenLastName: 'Villanueva',
    },

    address: {
      houseNumber: '12',
      streetVillageSubdivisionBarangay: 'Brgy. De La Paz, Camella Subdivision',
      cityMunicipality: 'Biñan',
      province: 'Laguna',
      zipCode: '4024',
    },

    nationalIds: {
      pagibigNumber: '1210-7890-1234',
      philhealthNumber: '01-987654321-0',
      tin: '567-890-123-000',
      sssNumber: '34-1234567-8',
    },

    contact: {
      mobilePrimaryPhone: '+63 918 234 5678',
      secondaryPhone: '+63 49 511 5678',
      personalEmail: 'ana.garcia@yahoo.com',
    },

    emergencyContacts: [
      {
        name: 'Carlos Garcia',
        relationship: 'Spouse',
        personalEmail: 'carlos.garcia@gmail.com',
        primaryPhone: '+63 917 345 6789',
      },
      {
        name: 'Rosa Villanueva',
        relationship: 'Mother',
        personalEmail: 'rosa.villanueva@yahoo.com',
        primaryPhone: '+63 919 876 5432',
      },
    ],

    onboardingDocuments: [
      { documentName: 'BIR 2316', fileUrl: '/docs/cand006/bir2316.pdf', signed: 'YES' },
      { documentName: 'NBI Clearance', fileUrl: '/docs/cand006/nbi_clearance.pdf', signed: 'YES' },
      { documentName: 'SSS E1', fileUrl: '/docs/cand006/sss_e1.pdf', signed: 'NO' },
      { documentName: 'PhilHealth MDR', fileUrl: '/docs/cand006/philhealth_mdr.pdf', signed: 'YES' },
      { documentName: 'Pag-IBIG MDF', fileUrl: '/docs/cand006/pagibig_mdf.pdf', signed: 'NO' },
    ],

    prehireValidationCompleted: false,
  },

  'CAND-010': {
    prehireStatus: 'PreHire Validation Review',
    prehireSubStatus: 'PreOnboarding Completed',
    prescreenInterviewCompleted: 'NO',
    prescreenInterviewDate: '',
    finalInterviewResult: 'Skipped',
    finalInterviewComplete: 'NO',
    finalInterviewDate: '',
    applicationSigned: 'YES',
    applicationSignedDate: '12/26/2025',
    offerSentDate: '12/26/2025',
    offerResponseDate: '12/26/2025',
    offerResponse: 'Accepted',
    backgroundCheckCompleted: 'NO',
    backgroundCheckDate: '',
    backgroundCheckResult: 'Skipped',
    preOnboardingCompleted: 'YES',
    preOnboardingCompletedDate: '12/26/2025',
    targetHireDate: '12/26/2025',
    departmentCode: 'IQOR.OPS.CPS.CAT.E.MER',
    mostRecentPrehireValidationCompletedBy: 'christinemae.deleon',
    mostRecentPrehireValidationCompletedDate: '12/26/2025',
    mostRecentNoShowActionBy: 'System',
    mostRecentNoShowDate: '12/30/2025',

    org: {
      jobReqId: '56831',
      country: 'PHL',
      legalEntity: 'RMS Collect Phils. Inc. (5812)',
      workLocation: 'Dasmarinas 01 (PHCV01)',
      functionalArea: 'Operations (OP01)',
      functionalSubArea: 'OP Contact Center (OP01_0002)',
      vertical: 'VT07',
      profitCenter: 'FLOWERS',
      opContactCenter: '',
      client: '1-800 FLOWERS (51700143)',
      deptCode: 'IQOR.OPS.CPS.CAT.E.MER',
      costCenter: 'PH041003',
      supervisorManager: 'toni.henderson',
    },

    job: {
      hireDate: '12/22/2025',
      event: 'Hire',
      eventReason: 'NEWHIRE',
      jobTitle: 'Agent (52000000)',
      localJobTitle: 'Agent',
      payGrade: 'AS4',
      standardWeeklyWorkHours: '40',
      iqorFTE: '1',
      isFulltimeEmployee: true,
      employeeClass: 'Employee',
      targetEndDateSeasonalTemp: '',
      probationaryPeriodEndDate: '',
      employeeNoticePeriod: 'No',
      workMode: 'Work at Home',
      willBeHybrid: 'NO',
      ableToBeOnsite: 'NO',
      isEmailNeeded: false,
      byod: 'NO',
      competencyIndicator: 'Leading One Self',
      loadingOneSelf: 'NO',
      trainer: '',
    },

    progression: {
      trainingStartDate: '12/17/2023',
      trainingEndDate: '01/21/2024',
      nestingStartDate: '',
      nestingEndDate: '',
    },

    employmentDates: {
      originalHireDate: '12/22/2025',
      acquisitionDate: '',
    },

    compensation: {
      payGroup: 'PH_5812_SemiMonthly (5070)',
      recurringPay: [
        { payComponentCode: 'CLOTH_ALLW_HRLY', amount: '₱3.33', frequency: 'Hourly' },
        { payComponentCode: 'LNDRY_ALLW_HRLY', amount: '₱2', frequency: 'Hourly' },
        { payComponentCode: 'MEAL_ALLW_HRLY', amount: '₱9.34', frequency: 'Hourly' },
        { payComponentCode: 'PHL_HRLY_BASE', amount: '₱10', frequency: 'Hourly' },
        { payComponentCode: 'RICE_ALLW_HRLY', amount: '₱13.33', frequency: 'Hourly' },
      ],
      nonRecurringPay: [],
    },

    personal: {
      firstName: 'Sora',
      middleName: '',
      lastName: 'Test',
      secondLastName: '',
      salutation: '',
      suffix: '',
      gender: 'Male',
      maritalStatus: 'Single',
      dateOfBirth: '01/01/2000',
      countryOfBirth: 'Philippines',
      nationality: 'Philippines',
      primaryLanguage: '',
      secondaryLanguage: '',
    },

    additionalPersonal: {
      placeOfBirthCityTown: 'Dasma',
      mothersMaidenFirstName: 'Ma',
      mothersMaidenMiddleName: '',
      mothersMaidenLastName: 'Test',
    },

    address: {
      houseNumber: '11',
      streetVillageSubdivisionBarangay: 'NA',
      cityMunicipality: 'Dasma',
      province: 'Cavite',
      zipCode: '4114',
    },

    nationalIds: {
      pagibigNumber: '',
      philhealthNumber: '',
      tin: '111-222-333',
      sssNumber: '',
    },

    contact: {
      mobilePrimaryPhone: '',
      secondaryPhone: '',
      personalEmail: 'sora.test@noreply.com',
    },

    emergencyContacts: [
      {
        name: 'Ma Test',
        relationship: 'Parent',
        personalEmail: '',
        primaryPhone: '01234560',
      },
      {
        name: '',
        relationship: '',
        personalEmail: '',
        primaryPhone: '',
      },
    ],

    onboardingDocuments: [
      { documentName: 'BIR_Certification of Non-Submission of 2316', fileUrl: '/docs/cand010/bir_cert.pdf', signed: 'Yes' },
      { documentName: 'New Hire Acknowledgement_PHL', fileUrl: '/docs/cand010/new_hire_ack.pdf', signed: 'Yes' },
    ],

    prehireValidationCompleted: false,
  },
};

// Legacy fake org codes that used to ship with the seed profiles. If a saved
// profile still carries one of them, normalize it to the real catalog code so
// the Prehire page's vertical → profit center → cost center cascade works.
const LEGACY_VERTICAL_FIXES: Record<string, string> = {
  'Financial Services': 'VT06',
  'Retail & Residential Services (VT07)': 'VT07',
};
const LEGACY_PROFIT_CENTER_FIXES: Record<string, string> = {
  'PC-PHL-SR01': 'CREDITOCOL',
  'PC-PHL-BN01': 'CREDITOCS',
  '1-800-Flowers (FLOWERS)': 'FLOWERS',
};
const LEGACY_COST_CENTER_FIXES: Record<string, string> = {
  'CC-OPS-PHL-042': 'PH051003',
  'CC-OPS-PHL-055': 'PH041023',
  '1-800-Flowers (PH041003)': 'PH041003',
};

function normalizeLegacyOrgCodes(profile: PrehireProfile): PrehireProfile {
  const { vertical, profitCenter, costCenter } = profile.org;
  const fixedVertical = LEGACY_VERTICAL_FIXES[vertical];
  const fixedProfitCenter = LEGACY_PROFIT_CENTER_FIXES[profitCenter];
  const fixedCostCenter = LEGACY_COST_CENTER_FIXES[costCenter];
  if (!fixedVertical && !fixedProfitCenter && !fixedCostCenter) return profile;
  return {
    ...profile,
    org: {
      ...profile.org,
      vertical: fixedVertical ?? vertical,
      profitCenter: fixedProfitCenter ?? profitCenter,
      costCenter: fixedCostCenter ?? costCenter,
    },
  };
}

export function getPrehireProfile(candidateId: string): PrehireProfile | null {
  const profile = SEED_PREHIRE_PROFILES[candidateId];
  return profile ? normalizeLegacyOrgCodes(profile) : null;
}

export function savePrehireProfile(candidateId: string, profile: PrehireProfile): void {
  SEED_PREHIRE_PROFILES[candidateId] = profile;
}
