export const SALARY_CALC_GEOS = ["PHL", "IND"] as const;
export type SalaryCalcGeo = (typeof SALARY_CALC_GEOS)[number];

export const SALARY_CALC_ENGINES: Record<SalaryCalcGeo, string> = {
  PHL: "VERBAL_OFFER",
  IND: "CTC",
};

export const SALARY_CALC_DEFAULTS: Record<SalaryCalcGeo, Record<string, unknown>> = {
  PHL: {
    marketSegments: [
      {
        id: "fresher",
        name: "Fresher",
        description: "No previous employment",
        defaultIncreasePct: 0,
        salaryInputActivated: false,
      },
      {
        id: "adapter",
        name: "Adapter",
        description: "Non-BPO background",
        defaultIncreasePct: 0,
        salaryInputActivated: false,
      },
      {
        id: "shifter",
        name: "Shifter",
        description: "BPO background",
        defaultIncreasePct: 10,
        salaryInputActivated: true,
      },
      {
        id: "rehire",
        name: "Rehire",
        description: "iQor revolving door policy",
        defaultIncreasePct: 0,
        salaryInputActivated: true,
      },
    ],
    timeMultipliers: {
      hoursPerDay: 8,
      daysPerMonth: 22,
      daysPerYear: 262,
    },
    allowances: [
      { id: "wah", name: "WAH (Work at Home)", amount: 3000, currency: "PHP", frequency: "Monthly" },
      { id: "byod", name: "BYOD (Bring Your Own Device)", amount: 1800, currency: "PHP", frequency: "Monthly" },
      { id: "rice", name: "Rice Allowance", amount: 2000, currency: "PHP", frequency: "Monthly" },
      { id: "clothing", name: "Clothing Allowance", amount: 500, currency: "PHP", frequency: "Monthly" },
      { id: "laundry", name: "Laundry Allowance", amount: 650, currency: "PHP", frequency: "Monthly" },
    ],
  },
  IND: {
    hoursSalaryStructure: {
      workingHoursPerMonth: 198,
      basicPctOfMonthlyBase: 50,
      adhocPctOfBasic: 50,
      hraPctOfBasic: 50,
    },
    providentFund: {
      pfContributionRatePct: 12,
      pfThreshold: 15000,
    },
    esic: {
      grossThreshold: 21000,
      employeeRatePct: 0.75,
      employerRatePct: 3.25,
    },
    gratuityBonus: {
      gratuityRatePct: 4.8,
      statutoryBonusRatePct: 8.33,
      bonusCapBasic: 21000,
    },
    insurance: {
      accidentalInsuranceMonthly: 13,
      termInsuranceMonthly: 173.75,
    },
  },
};
