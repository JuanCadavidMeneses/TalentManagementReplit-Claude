import { db } from '../storage.js';
import { foundationObjects } from '@workspace/db/schema';
import { eq, sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export async function seedFoundationObjects() {
  console.log('Seeding foundation objects (idempotent)...');

  // Load JSON to derive cross-object relationship metadata (work locations,
  // cost centers) used to compute legal_entity.allowedVerticals below.
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const dataPath = path.join(__dirname, 'foundationObjectsData.json');
  let workLocationsData: Array<{ code: string; legalEntityCode: string }> = [];
  let costCentersData: Array<{ workLocationCode: string; verticalCode: string }> = [];
  try {
    const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    workLocationsData = raw.workLocations ?? [];
    costCentersData = raw.costCenters ?? [];
  } catch (err) {
    console.warn('Could not read foundationObjectsData.json for derived metadata', err);
  }

  // Map workLocationCode -> legalEntityCode
  const wlToLe = new Map<string, string>();
  workLocationsData.forEach((wl) => wlToLe.set(wl.code, wl.legalEntityCode));

  // Map legalEntityCode -> Set<verticalCode> derived from cost centers whose
  // work location belongs to that legal entity. Empty set => "all verticals".
  const leToVerticals = new Map<string, Set<string>>();
  costCentersData.forEach((cc) => {
    const le = wlToLe.get(cc.workLocationCode);
    if (!le || !cc.verticalCode) return;
    if (!leToVerticals.has(le)) leToVerticals.set(le, new Set());
    leToVerticals.get(le)!.add(cc.verticalCode);
  });

  const objects: Array<{
    id: string;
    objectType: string;
    code: string;
    name: string;
    parentCode?: string;
    parentType?: string;
    metadata?: any;
    effectiveDate?: string;
    endDate?: string;
  }> = [];

  // ===== COUNTRIES =====
  const countries = [
    { code: 'AUS', name: 'Australia', currency: 'AUD' },
    { code: 'CAN', name: 'Canada', currency: 'CAD' },
    { code: 'COL', name: 'Colombia', currency: 'COP' },
    { code: 'EGY', name: 'Egypt', currency: 'EGP' },
    { code: 'HKG', name: 'Hong Kong', currency: 'HKD' },
    { code: 'IND', name: 'India', currency: 'INR' },
    { code: 'MEX', name: 'Mexico', currency: 'MXN' },
    { code: 'PAN', name: 'Panama', currency: 'PAB' },
    { code: 'PHL', name: 'Philippines', currency: 'PHP' },
    { code: 'POL', name: 'Poland', currency: 'PLN' },
    { code: 'TTO', name: 'Trinidad and Tobago', currency: 'TTD' },
    { code: 'USA', name: 'United States', currency: 'USD' },
  ];

  countries.forEach((c, i) => {
    objects.push({
      id: `country-${c.code}`,
      objectType: 'country',
      code: c.code,
      name: c.name,
      metadata: { currency: c.currency },
    });
  });

  // ===== FUNCTIONAL AREAS =====
  const functionalAreas = [
    { code: 'BD01', name: 'Business Development' },
    { code: 'EA01', name: 'Executive & General Admin' },
    { code: 'FI01', name: 'Finance' },
    { code: 'GS01', name: 'Global Support' },
    { code: 'HR01', name: 'Human Resources' },
    { code: 'IT01', name: 'Information Technology' },
    { code: 'LE01', name: 'Legal' },
    { code: 'MC01', name: 'Marketing & Communications' },
    { code: 'OP01', name: 'Operations' },
    { code: 'SM01', name: 'Sales & Marketing' },
  ];

  functionalAreas.forEach(fa => {
    objects.push({
      id: `fa-${fa.code}`,
      objectType: 'functional_area',
      code: fa.code,
      name: fa.name,
    });
  });

  // ===== FUNCTIONAL SUB AREAS =====
  const functionalSubAreas = [
    { id: '100', faCode: 'BD01', code: 'BD01_0001', name: 'BD Exec & Admin' },
    { id: '101', faCode: 'BD01', code: 'BD01_0002', name: 'BD Sales' },
    { id: '102', faCode: 'BD01', code: 'BD01_0003', name: 'BD Business Dev' },
    { id: '103', faCode: 'EA01', code: 'EA01_0001', name: 'EA Exec & Gen Admin' },
    { id: '104', faCode: 'FI01', code: 'FI01_0001', name: 'FI Exec & Admin' },
    { id: '105', faCode: 'FI01', code: 'FI01_0002', name: 'FI Verticals' },
    { id: '106', faCode: 'FI01', code: 'FI01_0003', name: 'FI Controllership & SS' },
    { id: '107', faCode: 'FI01', code: 'FI01_0004', name: 'FI Planning & Systems' },
    { id: '108', faCode: 'FI01', code: 'FI01_0006', name: 'FI Tax' },
    { id: '109', faCode: 'FI01', code: 'FI01_0007', name: 'FI Treasury' },
    { id: '110', faCode: 'FI01', code: 'FI01_0008', name: 'FI Pricing' },
    { id: '111', faCode: 'FI01', code: 'FI01_0009', name: 'FI Payroll' },
    { id: '145', faCode: 'GS01', code: 'GS01_0001', name: 'GS Exec & Admin' },
    { id: '146', faCode: 'GS01', code: 'GS01_0002', name: 'GS Geo Leadership' },
    { id: '147', faCode: 'GS01', code: 'GS01_0003', name: 'GS Global Learning' },
    { id: '148', faCode: 'GS01', code: 'GS01_0004', name: 'GS Optimization' },
    { id: '112', faCode: 'HR01', code: 'HR01_0001', name: 'HR Exec & Admin' },
    { id: '113', faCode: 'HR01', code: 'HR01_0002', name: 'HR General Services' },
    { id: '114', faCode: 'HR01', code: 'HR01_0003', name: 'HR Compensation' },
    { id: '115', faCode: 'HR01', code: 'HR01_0004', name: 'HR Talent Acquisition' },
    { id: '116', faCode: 'HR01', code: 'HR01_0005', name: 'HR Systems & SS' },
    { id: '117', faCode: 'HR01', code: 'HR01_0006', name: 'HR Global Learning' },
    { id: '118', faCode: 'HR01', code: 'HR01_0007', name: 'HR Payroll' },
    { id: '119', faCode: 'HR01', code: 'HR01_0008', name: 'HR Benefits' },
    { id: '120', faCode: 'HR01', code: 'HR01_0009', name: 'HR Medical Services' },
    { id: '121', faCode: 'IT01', code: 'IT01_0001', name: 'IT Exec & Admin' },
    { id: '122', faCode: 'IT01', code: 'IT01_0002', name: 'IT Transformation & Governance' },
    { id: '123', faCode: 'IT01', code: 'IT01_0003', name: 'IT Service Delivery' },
    { id: '124', faCode: 'IT01', code: 'IT01_0004', name: 'IT Data Sciences' },
    { id: '125', faCode: 'IT01', code: 'IT01_0005', name: 'IT Product' },
    { id: '126', faCode: 'IT01', code: 'IT01_0006', name: 'IT Solutions' },
    { id: '138', faCode: 'IT01', code: 'IT01_0007', name: 'IT Security' },
    { id: '139', faCode: 'IT01', code: 'IT01_0008', name: 'IT Project' },
    { id: '141', faCode: 'IT01', code: 'IT01_0009', name: 'IT Service Delivery Service Desk' },
    { id: '142', faCode: 'IT01', code: 'IT01_0010', name: 'IT Service Delivery Desktop' },
    { id: '143', faCode: 'IT01', code: 'IT01_0011', name: 'IT Service Delivery Infrastructure' },
    { id: '144', faCode: 'IT01', code: 'IT01_0012', name: 'IT Service Delivery ETL' },
    { id: '179', faCode: 'IT01', code: 'IT01_0013', name: 'IT Engineering' },
    { id: '180', faCode: 'IT01', code: 'IT01_0014', name: 'IT Product Development' },
    { id: '181', faCode: 'IT01', code: 'IT01_0015', name: 'IT Service Operations' },
    { id: '182', faCode: 'IT01', code: 'IT01_0016', name: 'IT AI & Analytics' },
    { id: '183', faCode: 'IT01', code: 'IT01_0017', name: 'IT Strategy & Governance' },
    { id: '127', faCode: 'LE01', code: 'LE01_0001', name: 'LE Exec & Admin' },
    { id: '128', faCode: 'LE01', code: 'LE01_0002', name: 'LE Services' },
    { id: '129', faCode: 'MC01', code: 'MC01_0001', name: 'MC Exec & Admin' },
    { id: '130', faCode: 'MC01', code: 'MC01_0002', name: 'MC Marketing' },
    { id: '131', faCode: 'MC01', code: 'MC01_0003', name: 'MC Communications' },
    { id: '132', faCode: 'OP01', code: 'OP01_0001', name: 'OP Exec & Admin' },
    { id: '133', faCode: 'OP01', code: 'OP01_0002', name: 'OP Contact Center' },
    { id: '134', faCode: 'OP01', code: 'OP01_0004', name: 'OP Facilities' },
    { id: '135', faCode: 'OP01', code: 'OP01_0005', name: 'OP Quality & Compliance' },
    { id: '136', faCode: 'OP01', code: 'OP01_0012', name: 'OP Workforce Mgmt' },
    { id: '137', faCode: 'OP01', code: 'OP01_0013', name: 'OP Finance' },
    { id: '140', faCode: 'OP01', code: 'OP01_0014', name: 'OP Continuous Improvement' },
    { id: '178', faCode: 'OP01', code: 'OP01_0015', name: 'OP Client Services' },
    { id: '149', faCode: 'SM01', code: 'SM01_0001', name: 'SM Exec & Admin' },
    { id: '150', faCode: 'SM01', code: 'SM01_0002', name: 'SM Marketing' },
    { id: '151', faCode: 'SM01', code: 'SM01_0003', name: 'SM Sales' },
  ];

  functionalSubAreas.forEach(fsa => {
    objects.push({
      id: `fsa-${fsa.code}`,
      objectType: 'functional_sub_area',
      code: fsa.code,
      name: fsa.name,
      parentCode: fsa.faCode,
      parentType: 'functional_area',
      metadata: { functionalSubAreaId: fsa.id },
    });
  });

  // ===== VERTICALS =====
  const verticals = [
    { code: 'VT04', name: 'MEDIA TECH' },
    { code: 'VT05', name: 'Data Solutions & Analytics' },
    { code: 'VT06', name: 'Financial & Commercial Services' },
    { code: 'VT07', name: 'Retail & Residential Services' },
    { code: 'VT08', name: 'Telcom Carriers' },
    { code: 'VT09', name: 'SG&A' },
    { code: 'VT10', name: 'Central Ops' },
    { code: 'VT13', name: 'JumpCrew' },
    { code: 'VT14', name: 'JumpCrew SGA' },
    { code: 'VT16', name: 'Cost Fixed' },
    { code: 'VT17', name: 'OP360' },
    { code: 'VT18', name: 'OP360 SG&A' },
    { code: 'VT99', name: 'Nonspecific' },
    { code: 'V14', name: 'General' },
  ];

  verticals.forEach(v => {
    objects.push({
      id: `vertical-${v.code}`,
      objectType: 'vertical',
      code: v.code,
      name: v.name,
    });
  });

  // ===== LEGAL ENTITIES =====
  const legalEntities = [
    { code: '116', name: 'Test', countryCode: 'HKG' },
    { code: '119', name: 'Test1', countryCode: 'USA' },
    { code: '1720', name: 'iQor Holdings US LLC', countryCode: 'USA' },
    { code: '1729', name: 'iQor Panama Inc', countryCode: 'PAN' },
    { code: '1737', name: 'JC iQor LLC', countryCode: 'USA' },
    { code: '1810', name: 'iQor India Services Private Limited', countryCode: 'IND' },
    { code: '2610', name: 'iQor Polska Sp. z o.o.', countryCode: 'POL' },
    { code: '2910', name: 'iQor Canada Ltd', countryCode: 'CAN' },
    { code: '2912', name: 'iQor Trinidad Limited', countryCode: 'TTO' },
    { code: '4810', name: 'iQor Colombia S.A.S.', countryCode: 'COL' },
  ];

  legalEntities.forEach(le => {
    const allowedSet = leToVerticals.get(le.code);
    const allowedVerticals = allowedSet && allowedSet.size > 0
      ? Array.from(allowedSet).sort()
      : null; // null => no restriction (all verticals allowed)
    objects.push({
      id: `le-${le.code}`,
      objectType: 'legal_entity',
      code: le.code,
      name: le.name,
      metadata: { countryCode: le.countryCode, allowedVerticals },
    });
  });

  // ===== PROFIT CENTERS =====
  const profitCenters = [
    { code: 'AEP', name: 'AEP', verticalCode: 'VT07', clientCode: '51700133', clientName: 'AMERICAN ELECTRIC POWER', tier: 'Tier 1' },
    { code: 'AGERO', name: 'Agero', verticalCode: 'VT07', clientCode: '51700141', clientName: 'AGERO', tier: 'Tier 1' },
    { code: 'AHSCLARK', name: 'AHS - Clark', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSCOLLECT', name: 'AHS - Collections', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 3' },
    { code: 'AHSCOLOMB', name: 'AHS - Colombia', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 3' },
    { code: 'AHSDASMA', name: 'AHS - Dasma', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSDAVAO', name: 'AHS - Davao', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSDOMEST', name: 'AHS - Domestic', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSFAIRVW', name: 'AHS - Fairview', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSSALES', name: 'AHS - Sales', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 3' },
    { code: 'AHSSALTTD', name: 'AHS Sales - Trinidad', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSSALTTO2', name: 'AHS Sales - TTO 2', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 3' },
    { code: 'AHSTTD', name: 'AHS - Trinidad', verticalCode: 'VT16', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AHSWFM', name: 'AHS - WFM', verticalCode: 'VT07', clientCode: '51000013', clientName: 'AMERICAN HOME SHIELD', tier: 'Tier 1' },
    { code: 'AIRBNB', name: 'AirBNB - Prohosts', verticalCode: 'VT13', clientCode: '51800053', clientName: 'AirBNB - Prohosts', tier: 'Not Applicable' },
    { code: 'ALLY', name: 'Ally', verticalCode: 'VT06', clientCode: '51700163', clientName: 'ALLY FINANCIAL', tier: 'Tier 1' },
    { code: 'AMEREN', name: 'Ameren', verticalCode: 'VT07', clientCode: '51700131', clientName: 'AMEREN SERVICES', tier: 'Tier 1' },
    { code: 'AMERIMARK', name: 'Amerimark', verticalCode: 'VT07', clientCode: '51700190', clientName: 'AMERIMARK', tier: 'Tier 1' },
    { code: 'AMZNDAVAO', name: 'Amazon - Davao', verticalCode: 'VT07', clientCode: '51358037', clientName: 'AMAZON', tier: 'Tier 1' },
    { code: 'AMZNFAIRVW', name: 'Amazon - Fairview', verticalCode: 'VT07', clientCode: '51358037', clientName: 'AMAZON', tier: 'Tier 1' },
    { code: 'AMZNTTD', name: 'Amazon - Trinidad', verticalCode: 'VT07', clientCode: '51358037', clientName: 'AMAZON', tier: 'Tier 1' },
    { code: 'APRIA', name: 'Apria', verticalCode: 'VT07', clientCode: '51700151', clientName: 'APRIA HEALTHCARE', tier: 'Tier 1' },
    { code: 'ASURIONCHA', name: 'Asurion - Charlotte', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ASURIONHOU', name: 'Asurion - Houston', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ASURIONMER', name: 'Asurion - Meridian', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ASURIONMIR', name: 'Asurion - Miramar', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ASURIONPAN', name: 'Asurion - Panama', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ASURIONPLA', name: 'Asurion - Plano', verticalCode: 'VT08', clientCode: '51700126', clientName: 'ASURION', tier: 'Tier 1' },
    { code: 'ATT', name: 'AT&T', verticalCode: 'VT06', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 3' },
    { code: 'ATTFIXED', name: 'Fixed Costs - ATT', verticalCode: 'VT16', clientCode: '51800039', clientName: 'Fixed Cost', tier: 'Tier 1' },
    { code: 'ATTORNEY', name: 'Attorney', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'ATTUVCOLL', name: 'ATT - UVCOLL', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'AVANGRDCMP', name: 'Avangrid-CMP', verticalCode: 'VT07', clientCode: '51700178', clientName: 'IBERDROLA', tier: 'Tier 3' },
    { code: 'AVANGRDNY', name: 'Avangrid-NY', verticalCode: 'VT07', clientCode: '51700178', clientName: 'IBERDROLA', tier: 'Tier 3' },
    { code: 'AVANGRDPH', name: 'Avangrid-PH', verticalCode: 'VT07', clientCode: '51700178', clientName: 'IBERDROLA', tier: 'Tier 3' },
    { code: 'AVANGRDSCG', name: 'Avangrid-SCG', verticalCode: 'VT07', clientCode: '51700178', clientName: 'IBERDROLA', tier: 'Tier 3' },
    { code: 'AVANGRID', name: 'Avangrid', verticalCode: 'VT07', clientCode: '51700178', clientName: 'IBERDROLA', tier: 'Tier 1' },
    { code: 'BANKRUPTCY', name: 'Bankruptcy', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'BELL', name: 'Bell', verticalCode: 'VT08', clientCode: '51700149', clientName: 'BELL', tier: 'Tier 1' },
    { code: 'BELLDOMEST', name: 'Bell Domestic', verticalCode: 'VT08', clientCode: '51700149', clientName: 'BELL', tier: 'Tier 1' },
    { code: 'BELLPGASUS', name: 'Bell Pegasus', verticalCode: 'VT08', clientCode: '51700149', clientName: 'BELL', tier: 'Tier 1' },
    { code: 'BENEFITFOC', name: 'BenefitFocus', verticalCode: 'VT07', clientCode: '51800029', clientName: 'BENEFIT FOCUS', tier: 'Tier 1' },
    { code: 'BIGLOTS', name: 'Big Lots', verticalCode: 'VT07', clientCode: '51700175', clientName: 'BIG LOTS', tier: 'Tier 1' },
    { code: 'BUSSERVICE', name: 'Business Services', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'CACOMM', name: 'Canada - Commercial', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'CAPONEAUTO', name: 'CapOne - Auto', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CAPONECASH', name: 'CapOne - Cash', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CAPONEILCO', name: 'CapOne - Iloilo Coll', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 3' },
    { code: 'CAPONEILO', name: 'CapOne - Iloilo', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CAPONEPLNO', name: 'CapOne - Plano', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CAPONEUKCA', name: 'CapOne - UK Care', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CAPONEUKCO', name: 'CapOne - UK Collect', verticalCode: 'VT06', clientCode: '51700128', clientName: 'CAPITAL ONE', tier: 'Tier 1' },
    { code: 'CASHAPPS', name: 'Cash Applications', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'CATLGSHRD', name: 'Catalog Shared', verticalCode: 'VT07', clientCode: '51700129', clientName: 'RRS CLIENT POOL', tier: 'Tier 1' },
    { code: 'CENTERPT', name: 'Centerpoint', verticalCode: 'VT07', clientCode: '51700134', clientName: 'CENTERPOINT ENERGY SVC', tier: 'Tier 1' },
    { code: 'CHADWICKS', name: 'Chadwicks', verticalCode: 'VT07', clientCode: '51700172', clientName: 'CHADWICKS', tier: 'Tier 1' },
    { code: 'CHASEFP', name: 'Chase FP', verticalCode: 'VT06', clientCode: '51700164', clientName: 'CHASE BANK', tier: 'Tier 1' },
    { code: 'CHRGBACKS', name: 'Chargebacks', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'COLDWATER', name: 'Coldwater Creek', verticalCode: 'VT07', clientCode: '51800031', clientName: 'Coldwater Creek', tier: 'Tier 1' },
    { code: 'COLLECTION', name: 'Collections', verticalCode: 'VT07', clientCode: '51700129', clientName: 'RRS CLIENT POOL', tier: 'Tier 1' },
    { code: 'COMMIQOR', name: 'Commercial - iQor', verticalCode: 'VT07', clientCode: '51700129', clientName: 'RRS CLIENT POOL', tier: 'Tier 1' },
    { code: 'COMMTP', name: 'Commercial - TP', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'COMPLIANCE', name: 'Compliance', verticalCode: 'VT10', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'CONNS', name: 'Conns - India', verticalCode: 'VT06', clientCode: '51700161', clientName: "CONN'S", tier: 'Tier 1' },
    { code: 'CONNSPH', name: 'Conns - Philippines', verticalCode: 'VT06', clientCode: '51700161', clientName: "CONN'S", tier: 'Tier 3' },
    { code: 'CONNSTTO', name: 'Conns - Trinidad', verticalCode: 'VT06', clientCode: '51700161', clientName: "CONN'S", tier: 'Tier 3' },
    { code: 'CREDITOCOL', name: 'Credit One-Coll', verticalCode: 'VT06', clientCode: '51700159', clientName: 'CREDIT ONE FINANCIAL', tier: 'Tier 1' },
    { code: 'CREDITOCS', name: 'Credit One-CS', verticalCode: 'VT06', clientCode: '51700159', clientName: 'CREDIT ONE FINANCIAL', tier: 'Tier 1' },
    { code: 'CREDITSHOP', name: 'Mercury Financial-US', verticalCode: 'VT06', clientCode: '51700173', clientName: 'CREDITSHOP', tier: 'Tier 1' },
    { code: 'CREDOCSCOL', name: 'Credit One-CS COL', verticalCode: 'VT06', clientCode: '51700159', clientName: 'CREDIT ONE FINANCIAL', tier: 'Tier 3' },
    { code: 'CREDOCSTTD', name: 'Credit One-CS TTO', verticalCode: 'VT06', clientCode: '51700159', clientName: 'CREDIT ONE FINANCIAL', tier: 'Tier 3' },
    { code: 'DATAECOSYS', name: 'Data Ecosystem', verticalCode: 'VT05', clientCode: '51700157', clientName: 'DSL CLIENT POOL', tier: 'Tier 1' },
    { code: 'DATASVCGRP', name: 'Data Services Group', verticalCode: 'VT07', clientCode: '51700165', clientName: 'DATA SERVICES GROUP', tier: 'Tier 1' },
    { code: 'DEBTBUYERS', name: 'Debt Buyers', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'DIDI', name: 'Didi', verticalCode: 'VT07', clientCode: '51000018', clientName: 'DIDI CHUXING TECHNOLOGY CO', tier: 'Tier 1' },
    { code: 'DRIVECRED', name: 'Drive Credit', verticalCode: 'VT13', clientCode: '51800054', clientName: 'Drive Credit', tier: 'Not Applicable' },
    { code: 'DTVBGIPH', name: 'DTV - BGI PH', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'DTVCOMM', name: 'DTV - Comm', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'DTVESP', name: 'DTV - ESP', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'DTVIVR', name: 'DTV - IVR', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'DTVRSH', name: 'DTV - RSH', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'DTVSANRSA', name: 'DTV - Santa Rosa', verticalCode: 'VT04', clientCode: '51700125', clientName: 'MEDIA TECH', tier: 'Tier 1' },
    { code: 'EMED', name: 'eMed', verticalCode: 'VT07', clientCode: '51800030', clientName: 'Emed', tier: 'Tier 1' },
    { code: 'ENERGYTX', name: 'Energy Texas', verticalCode: 'VT07', clientCode: '51800036', clientName: 'Energy Texas', tier: 'Tier 3' },
    { code: 'ENERJET', name: 'Lynx', verticalCode: 'VT07', clientCode: '51800033', clientName: 'Lynx Airlines', tier: 'Tier 1' },
    { code: 'EXECUTIVE', name: 'Executive', verticalCode: 'VT99', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'FCSFIXED', name: 'Fixed Costs - FCS', verticalCode: 'VT16', clientCode: '51800039', clientName: 'Fixed Cost', tier: 'Tier 1' },
    { code: 'FEDEX', name: 'FedEx', verticalCode: 'VT06', clientCode: '51800028', clientName: 'Fedex', tier: 'Tier 1' },
    { code: 'FEDEXTP', name: 'FedEx - TP', verticalCode: 'VT06', clientCode: '51800028', clientName: 'Fedex', tier: 'Tier 3' },
    { code: 'FEMA', name: 'FEMA', verticalCode: 'VT06', clientCode: '51800050', clientName: 'TTEC', tier: 'Tier 3' },
    { code: 'FINANCECON', name: 'Finance-Con Global', verticalCode: 'VT18', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'FINANCEFPA', name: 'Finance-FPA', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'FINANCETAX', name: 'Finance-Tax', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'FINANCETRS', name: 'Finance-Treasury', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 1' },
    { code: 'FINGERHUT', name: 'Fingerhut', verticalCode: 'VT07', clientCode: '51700160', clientName: 'FINGERHUT', tier: 'Tier 1' },
    { code: 'FINGRHUTCS', name: 'Fingerhut - CS', verticalCode: 'VT07', clientCode: '51700160', clientName: 'FINGERHUT', tier: 'Tier 1' },
    { code: 'FINMANFTG', name: 'Finance/Mfg - US', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 1' },
    { code: 'FINMANFTTO', name: 'Finance/Mfg-Trinidad', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 3' },
    { code: 'FIRSTPTYCA', name: 'First Party - CA', verticalCode: 'VT08', clientCode: '51700189', clientName: 'ROGERS COMMUNICATIONS', tier: 'Tier 1' },
    { code: 'FLOWERS', name: '1-800-Flowers', verticalCode: 'VT07', clientCode: '51700143', clientName: '1-800 FLOWERS', tier: 'Tier 1' },
    { code: 'FLOWERSCA', name: '1-800-Flowers (CAN)', verticalCode: 'VT07', clientCode: '51700143', clientName: '1-800 FLOWERS', tier: 'Tier 1' },
    { code: 'FLOWERSTT', name: '1-800-Flowers (TTO)', verticalCode: 'VT07', clientCode: '51700143', clientName: '1-800 FLOWERS', tier: 'Tier 1' },
    { code: 'FORD', name: 'Ford', verticalCode: 'VT07', clientCode: '51700146', clientName: 'FORD', tier: 'Tier 1' },
    { code: 'FRONTAIR', name: 'Frontier Airlines', verticalCode: 'VT07', clientCode: '51000022', clientName: 'FRONTIER AIRLINES', tier: 'Tier 1' },
    { code: 'FRONTAIRCO', name: 'Front Air - Colombia', verticalCode: 'VT07', clientCode: '51000022', clientName: 'FRONTIER AIRLINES', tier: 'Tier 3' },
    { code: 'FRONTAIRIL', name: 'Front Air - Iloilo', verticalCode: 'VT07', clientCode: '51000022', clientName: 'FRONTIER AIRLINES', tier: 'Tier 3' },
    { code: 'FRONTAIRME', name: 'Front Air - Meridian', verticalCode: 'VT07', clientCode: '51000022', clientName: 'FRONTIER AIRLINES', tier: 'Tier 2' },
    { code: 'FULLBTYBRN', name: 'Full Beauty Brands', verticalCode: 'VT07', clientCode: '51000023', clientName: 'FULL BEAUTY BRANDS', tier: 'Tier 2' },
    { code: 'GOOGLE', name: 'Google', verticalCode: 'VT06', clientCode: '51700092', clientName: 'GOOGLE', tier: 'Tier 2' },
    { code: 'GREATWOLF', name: 'Great Wolf Lodge', verticalCode: 'VT07', clientCode: '51800027', clientName: 'Great Wolf Lodge', tier: 'Tier 2' },
    { code: 'HANDDPH', name: 'Harry and David - PH', verticalCode: 'VT07', clientCode: '51700143', clientName: '1-800 FLOWERS', tier: 'Tier 3' },
    { code: 'HANDDTT', name: 'Harry & David - TT', verticalCode: 'VT07', clientCode: '51700143', clientName: '1-800 FLOWERS', tier: 'Tier 3' },
    { code: 'HEALTHPDOM', name: 'HealthPlan Svc - Dom', verticalCode: 'VT07', clientCode: '51700132', clientName: 'HealthPlan', tier: 'Tier 3' },
    { code: 'HEALTHPLAN', name: 'HealthPlan Svc', verticalCode: 'VT07', clientCode: '51700132', clientName: 'HealthPlan', tier: 'Tier 3' },
    { code: 'HMA', name: 'HMA', verticalCode: 'VT07', clientCode: '51700150', clientName: 'HEALTHCARE MGMT ADMIN', tier: 'Tier 2' },
    { code: 'HOMESERVE', name: 'Home Serve USA', verticalCode: 'VT07', clientCode: '51700177', clientName: 'HOME SERVICE USA', tier: 'Tier 2' },
    { code: 'HONGKONG', name: 'Hong Kong', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 2' },
    { code: 'HP', name: 'HP', verticalCode: 'VT06', clientCode: '51053608', clientName: 'HP', tier: 'Tier 2' },
    { code: 'HRCORP', name: 'HR-Corp', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'HRIS', name: 'HR-IS', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'HRPH', name: 'HR-Philippines', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'HRRECPH', name: 'HR-Recruitment PH', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 3' },
    { code: 'HRRECUS', name: 'HR-Recruitment US', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 3' },
    { code: 'HRTRAINING', name: 'HR-Training', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'HRUS', name: 'HR-US', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'INSURBPO', name: 'Insurance BPO', verticalCode: 'VT07', clientCode: '51700129', clientName: 'RRS CLIENT POOL', tier: 'Tier 2' },
    { code: 'INSURRMS', name: 'Insurance RMS', verticalCode: 'VT07', clientCode: '51700129', clientName: 'RRS CLIENT POOL', tier: 'Tier 2' },
    { code: 'INTOFTHING', name: 'Internet of Things', verticalCode: 'VT07', clientCode: '51000012', clientName: 'JOHNSON CONTROLS INTERNATIONAL', tier: 'Tier 2' },
    { code: 'JCSGACORP', name: 'JC SGA - Corp', verticalCode: 'VT14', clientCode: '51800040', clientName: 'Services', tier: 'Not Applicable' },
    { code: 'JCSGAXCORP', name: 'JC SGA - X Corp', verticalCode: 'VT14', clientCode: '51800040', clientName: 'Services', tier: 'Not Applicable' },
    { code: 'JCSGAADPST', name: 'JC SGA - AdPost', verticalCode: 'VT14', clientCode: '51800040', clientName: 'Services', tier: 'Not Applicable' },
    { code: 'KONTOOR', name: 'Kontoor Brands', verticalCode: 'VT07', clientCode: '51800041', clientName: 'Kontoor Brands', tier: 'Tier 3' },
    { code: 'LEAPFROG', name: 'Leapfrog', verticalCode: 'VT07', clientCode: '51700144', clientName: 'LEAPFROG ENTERPRISES', tier: 'Tier 2' },
    { code: 'LEGAL', name: 'Legal', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'MARKETING', name: 'Marketing', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'NAAPAC', name: 'NA APAC', verticalCode: 'VT05', clientCode: '51800038', clientName: 'DSA', tier: 'Tier 2' },
    { code: 'NATGRID', name: 'Nat Grid', verticalCode: 'VT07', clientCode: '51700166', clientName: 'NATIONAL GRID', tier: 'Tier 2' },
    { code: 'NAVIENTPVT', name: 'Navient - Private', verticalCode: 'VT06', clientCode: '51700154', clientName: 'SALLIE MAE', tier: 'Tier 2' },
    { code: 'OPERATIONS', name: 'Operations', verticalCode: 'VT10', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'PROCESSING', name: 'Processing', verticalCode: 'VT10', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'RRSFIXED', name: 'Fixed Costs - RRS', verticalCode: 'VT16', clientCode: '51800039', clientName: 'Fixed Cost', tier: 'Tier 2' },
    { code: 'SALES', name: 'Sales', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'SGATITAN', name: 'SGA Titan', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'TECHINFRAS', name: 'Tech-Infrastructure', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'TECHINNOV', name: 'Tech-Innovation', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 2' },
    { code: 'TECHDSA', name: 'Tech-DSA', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Tier 3' },
    { code: 'TERMINIX', name: 'Terminix', verticalCode: 'VT07', clientCode: '51000015', clientName: 'TERMINIX', tier: 'Tier 2' },
    { code: 'WALMART', name: 'Walmart', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 3' },
    { code: 'WALMARTCOL', name: 'Walmart - Colombia', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 3' },
    { code: 'WALMARTDAV', name: 'Walmart - Davao', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 3' },
    { code: 'WALMARTIND', name: 'Walmart - India', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 3' },
    { code: 'WALMARTEGY', name: 'Walmart - Egypt', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 1' },
    { code: 'WALMARTAUS', name: 'Walmart - Australia', verticalCode: 'VT07', clientCode: '51700169', clientName: 'WALMART', tier: 'Tier 1' },
    { code: 'WECBUSSERV', name: 'WEC Business Service', verticalCode: 'VT07', clientCode: '51700130', clientName: 'WEC BUSINESS SVC', tier: 'Tier 3' },
    { code: 'WECBUSPH', name: 'WEC Business Services PH', verticalCode: 'VT07', clientCode: '51700130', clientName: 'WEC BUSINESS SVC', tier: 'Tier 3' },
    { code: 'WECBUSPAN', name: 'WEC Business Services PAN', verticalCode: 'VT07', clientCode: '51700130', clientName: 'WEC BUSINESS SVC', tier: 'Tier 3' },
    { code: 'VOYSO', name: 'Voyso', verticalCode: 'VT07', clientCode: '51800025', clientName: 'VOYSO', tier: 'Tier 3' },
    { code: 'ZOTEC', name: 'Zotec', verticalCode: 'VT07', clientCode: '51700182', clientName: 'ZOTEC PARTNERS LLC', tier: 'Tier 3' },
    { code: 'AAOREN', name: 'AAOREN', verticalCode: 'VT07', clientCode: '51700133', clientName: 'AMERICAN ELECTRIC POWER', tier: 'Tier 3' },
    { code: 'PRINTIFY', name: 'Printify', verticalCode: 'VT07', clientCode: '51800045', clientName: 'Printify Inc.', tier: 'Tier 3' },
    { code: 'THRIVEWORK', name: 'Thriveworks', verticalCode: 'VT07', clientCode: '51800043', clientName: 'Thriveworks', tier: 'Tier 3' },
    { code: 'THRIVECOL', name: 'Thriveworks Colombia', verticalCode: 'VT07', clientCode: '51800043', clientName: 'Thriveworks', tier: 'Tier 3' },
    { code: 'RIENERGY', name: 'Rhode Island Energy', verticalCode: 'VT07', clientCode: '51800044', clientName: 'Energy & Healthcare', tier: 'Tier 3' },
    { code: 'RIENERGYCO', name: 'RI Energy Colombia', verticalCode: 'VT07', clientCode: '51800044', clientName: 'Energy & Healthcare', tier: 'Tier 3' },
    { code: 'MIAAESTHIC', name: 'Mia Aesthetics', verticalCode: 'VT07', clientCode: '51800042', clientName: 'Mia Aesthetics', tier: 'Tier 3' },
    { code: 'SILVERSTAR', name: 'Silver Star', verticalCode: 'VT07', clientCode: '51800035', clientName: 'Silver Star', tier: 'Tier 3' },
    { code: 'SYNCHCARE', name: 'Synchrony Care', verticalCode: 'VT06', clientCode: '51700162', clientName: 'SYNCHRONY FINANCIAL', tier: 'Tier 3' },
    { code: 'SYNCPVTLBL', name: 'Synchrony Pl', verticalCode: 'VT06', clientCode: '51700162', clientName: 'SYNCHRONY FINANCIAL', tier: 'Tier 2' },
    { code: 'SYNCRECOV', name: 'Synchrony Recovery', verticalCode: 'VT06', clientCode: '51700162', clientName: 'SYNCHRONY FINANCIAL', tier: 'Tier 2' },
    { code: 'SYNCSALFIN', name: 'Synchrony Sales FI', verticalCode: 'VT06', clientCode: '51700162', clientName: 'SYNCHRONY FINANCIAL', tier: 'Tier 2' },
    { code: 'XCORP', name: 'X Corp', verticalCode: 'VT09', clientCode: '51800040', clientName: 'Services', tier: 'Not Applicable' },
    { code: 'PIZZAHUT', name: 'Pizza Hut', verticalCode: 'VT07', clientCode: '51700140', clientName: "YUM! BRANDS", tier: 'Tier 2' },
    { code: 'TCFIXED', name: 'Fixed Costs - TCC', verticalCode: 'VT16', clientCode: '51800039', clientName: 'Fixed Cost', tier: 'Tier 2' },
    { code: 'WFMGTFIXED', name: 'Fixed Cost - WF Mgmt', verticalCode: 'VT16', clientCode: '51800039', clientName: 'Fixed Cost', tier: 'Tier 3' },
    { code: 'WINDSTREAM', name: 'Windstream-TTO', verticalCode: 'VT06', clientCode: '51700138', clientName: 'FCS CLIENT POOL', tier: 'Tier 3' },
    { code: 'TECHHEALTH', name: 'TechHealth - PH', verticalCode: 'VT06', clientCode: '51700127', clientName: 'TYTOCARE', tier: 'Tier 2' },
    { code: 'TECHHEALUS', name: 'TechHealth - US', verticalCode: 'VT06', clientCode: '51700127', clientName: 'TYTOCARE', tier: 'Tier 3' },
    { code: 'SALLIEFED', name: 'Sallie Mae - Fed', verticalCode: 'VT06', clientCode: '51700154', clientName: 'SALLIE MAE', tier: 'Tier 2' },
    { code: 'SANTAROSA', name: 'Santa Rosa Comm Hlth', verticalCode: 'VT07', clientCode: '51800034', clientName: 'Santa Rosa Hospital', tier: 'Tier 2' },
    { code: 'VERIZONCOL', name: 'Verizon-Coll', verticalCode: 'VT06', clientCode: '51900001', clientName: 'VERIZON', tier: 'Tier 1' },
    { code: 'TMOBILECC', name: 'T-Mobile-CC', verticalCode: 'VT07', clientCode: '51900002', clientName: 'T-MOBILE', tier: 'Tier 1' },
    { code: 'SPRINTQA', name: 'Sprint-QA', verticalCode: 'VT07', clientCode: '51900003', clientName: 'SPRINT', tier: 'Tier 2' },
    { code: 'COMCASTWFM', name: 'Comcast-WFM', verticalCode: 'VT10', clientCode: '51900004', clientName: 'COMCAST', tier: 'Tier 3' },
    { code: 'METAOPS', name: 'Meta-Ops', verticalCode: 'VT10', clientCode: '51900005', clientName: 'META', tier: 'Tier 3' },
    { code: 'ACCENTUREIT', name: 'Accenture-IT', verticalCode: 'VT09', clientCode: '51900006', clientName: 'ACCENTURE', tier: 'Tier 2' },
    { code: 'TASKUSDATA', name: 'TaskUs-Data', verticalCode: 'VT10', clientCode: '51900007', clientName: 'TASKUS', tier: 'Tier 1' },
  ];

  profitCenters.forEach(pc => {
    objects.push({
      id: `pc-${pc.code}`,
      objectType: 'profit_center',
      code: pc.code,
      name: pc.name,
      parentCode: pc.verticalCode,
      parentType: 'vertical',
      metadata: { clientCode: pc.clientCode, clientName: pc.clientName, tier: pc.tier },
    });
  });

  // ===== CLIENTS (deduplicated from profit center metadata) =====
  const clientMap = new Map<string, { code: string; name: string }>();
  profitCenters.forEach(pc => {
    if (pc.clientCode && !clientMap.has(pc.clientCode)) {
      clientMap.set(pc.clientCode, { code: pc.clientCode, name: pc.clientName });
    }
  });
  clientMap.forEach(client => {
    objects.push({
      id: `client-${client.code}`,
      objectType: 'client',
      code: client.code,
      name: client.name,
    });
  });

  // ===== COST CENTERS FOR ADDED PROFIT CENTERS =====
  // Cost centers for the new profit centers added above (Verizon, T-Mobile,
  // Sprint, Comcast, Meta, Accenture, TaskUs). Real catalog cost centers
  // are loaded from foundationObjectsData.json by seedWorkLocationsAndCostCenters;
  // this block just covers the new business clients that don't yet have
  // entries in that JSON. Each cost center mirrors its profit center name
  // following the catalog convention.
  const extraCostCenters: Array<{
    code: string;
    name: string;
    profitCenterCode: string;
  }> = [
    { code: 'PH990001', name: 'Verizon-Coll', profitCenterCode: 'VERIZONCOL' },
    { code: 'PH990002', name: 'T-Mobile-CC', profitCenterCode: 'TMOBILECC' },
    { code: 'PH990003', name: 'Sprint-QA', profitCenterCode: 'SPRINTQA' },
    { code: 'PH990004', name: 'Comcast-WFM', profitCenterCode: 'COMCASTWFM' },
    { code: 'PH990005', name: 'Meta-Ops', profitCenterCode: 'METAOPS' },
    { code: 'PH990006', name: 'Accenture-IT', profitCenterCode: 'ACCENTUREIT' },
    { code: 'PH990007', name: 'TaskUs-Data', profitCenterCode: 'TASKUSDATA' },
  ];
  // Sample lead-day overrides keyed by cost center code (default 30 below)
  const ccLeadOverrides: Record<string, number> = {
    PH990001: 14,
    PH990002: 21,
    PH990003: 45,
    PH990004: 7,
    PH990005: 60,
    PH990006: 14,
    PH990007: 45,
  };
  extraCostCenters.forEach((cc) => {
    objects.push({
      id: `cc-${cc.code}`,
      objectType: 'cost_center',
      code: cc.code,
      name: cc.name,
      parentCode: cc.profitCenterCode,
      parentType: 'profit_center',
      metadata: { description: 'DIR', leadDays: ccLeadOverrides[cc.code] ?? 30 },
    });
  });

  // Insert in batches of 50 to avoid query size limits.
  // Use upsert so existing rows pick up newly added relationship metadata
  // (e.g. legal_entity.allowedVerticals, profit_center.metadata.clientCode).
  const batchSize = 50;
  for (let i = 0; i < objects.length; i += batchSize) {
    const batch = objects.slice(i, i + batchSize);
    await db
      .insert(foundationObjects)
      .values(batch)
      .onConflictDoUpdate({
        target: foundationObjects.id,
        set: {
          objectType: sql`excluded.object_type`,
          code: sql`excluded.code`,
          name: sql`excluded.name`,
          parentCode: sql`excluded.parent_code`,
          parentType: sql`excluded.parent_type`,
          metadata: sql`excluded.metadata`,
          effectiveDate: sql`excluded.effective_date`,
          endDate: sql`excluded.end_date`,
          updatedAt: sql`now()`,
        },
      });
  }

  console.log(`Foundation objects seeded: ${objects.length} records`);
}
