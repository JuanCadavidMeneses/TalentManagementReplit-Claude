import { OfferApprovalStorage, db } from "../storage.js";
import { offerApprovals as offerApprovalsTable } from "@workspace/db/schema";
import { eq, like } from "drizzle-orm";

// Legacy placeholder "PC-xxxx" profit centers mapped to real
// foundation-objects catalog codes, keyed by requisition client
// (56009 GOOGLE, 56010/56016 META, 56011/56017 ACCENTURE, 56012 TASKUS).
const LEGACY_PC_BY_REQUISITION: Record<string, string> = {
  "56009": "GOOGLE",
  "56010": "METAOPS",
  "56011": "ACCENTUREIT",
  "56012": "TASKUSDATA",
  "56016": "METAOPS",
  "56017": "ACCENTUREIT",
};

/**
 * Seeds example offer approval requests for the Offer Approvals dashboard.
 * Idempotent: only inserts rows whose offerId is missing. Never deletes.
 * Covers the required variety: pending (fresh + overdue), sent back,
 * approved (completed), rejected, delegated, and both request types.
 */
export async function seedOfferApprovals(): Promise<void> {
  // Idempotent reconcile: earlier seed baselines wrote placeholder
  // "PC-xxxx" profit centers that don't exist in the foundation-objects
  // catalog. Converge any persisted rows still carrying them to real
  // catalog codes on every boot (same pattern as the requisition
  // profit-center backfill). Failures surface via console.error.
  try {
    const stale = await db
      .select({
        id: offerApprovalsTable.id,
        requisitionId: offerApprovalsTable.requisitionId,
      })
      .from(offerApprovalsTable)
      .where(like(offerApprovalsTable.profitCenter, "PC-%"));
    let reconciled = 0;
    for (const row of stale) {
      const pc = LEGACY_PC_BY_REQUISITION[row.requisitionId ?? ""] ?? "OPERATIONS";
      await db
        .update(offerApprovalsTable)
        .set({ profitCenter: pc, updatedAt: new Date() })
        .where(eq(offerApprovalsTable.id, row.id));
      reconciled += 1;
    }
    console.log(
      `[seedOfferApprovals] Profit-center reconcile: ${reconciled} placeholder row(s) updated.`,
    );
  } catch (err) {
    console.error("[seedOfferApprovals] Profit-center reconcile failed:", err);
  }

  const existing = await OfferApprovalStorage.getAll();
  const existingOfferIds = new Set(existing.map((r: any) => r.offerId));

  const rows = [
    {
      id: "oa-1001",
      offerId: "OFR-2026-1001",
      applicantName: "Maria Santos",
      jobTitle: "Customer Service Agent",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "28000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/16/2026",
      targetHire: "08/03/2026",
      offerCreationDate: "07/16/2026",
      offerExpiryDate: "07/30/2026",
      isRehire: false,
      hiringManager: "Michael Chen",
      createdBy: "Ana Reyes",
      recruiter: "Sarah Chen",
      requisitionId: "56009",
      location: "Manila",
      profitCenter: "GOOGLE",
      costCenter: "CC-4501",
      tier: "Tier 2",
      approvalStatus: "Pending",
      pendingHours: 52,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "approved", receivedDate: "07/16/2026", actionDate: "07/17/2026", comment: "Salary within band, good to proceed." },
        { order: 2, fullName: "Ramon Dela Cruz", state: "current", receivedDate: "07/17/2026" },
        { order: 3, fullName: "Grace Lim", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 28,000", payout: "Semi-monthly" },
        { component: "Rice allowance", amount: "PHP 2,000", payout: "Monthly" },
        { component: "Performance bonus", amount: "PHP 5,000", payout: "Quarterly" },
      ],
    },
    {
      id: "oa-1002",
      offerId: "OFR-2026-1002",
      applicantName: "Jerome Villanueva",
      jobTitle: "Team Lead, Operations",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "45000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: true,
      initiated: "07/10/2026",
      targetHire: "07/27/2026",
      offerCreationDate: "07/10/2026",
      offerExpiryDate: "07/24/2026",
      isRehire: false,
      hiringManager: "Karen Uy",
      createdBy: "Ana Reyes",
      recruiter: "Mike Johnson",
      requisitionId: "56010",
      location: "Cebu City",
      profitCenter: "METAOPS",
      costCenter: "CC-4602",
      tier: "Tier 3",
      approvalStatus: "Pending",
      pendingHours: 210,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "approved", receivedDate: "07/10/2026", actionDate: "07/11/2026" },
        { order: 2, fullName: "Paolo Garcia", state: "current", receivedDate: "07/11/2026" },
        { order: 3, fullName: "Grace Lim", state: "pending" },
        { order: 4, fullName: "Victor Tan", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 45,000", payout: "Semi-monthly" },
        { component: "Leadership allowance", amount: "PHP 4,000", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1003",
      offerId: "OFR-2026-1003",
      applicantName: "Angelica Ramos",
      jobTitle: "Quality Analyst",
      requestType: "Crossboarding",
      template: "Salaried / Non agent",
      targetedSalary: "32000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/14/2026",
      targetHire: "08/10/2026",
      offerCreationDate: "07/14/2026",
      offerExpiryDate: "07/28/2026",
      isRehire: false,
      hiringManager: "Michael Chen",
      createdBy: "Joyce Mendoza",
      recruiter: "Sarah Chen",
      requisitionId: "56011",
      location: "Davao",
      profitCenter: "ACCENTUREIT",
      costCenter: "CC-4703",
      tier: "Tier 2",
      approvalStatus: "Pending",
      pendingHours: 96,
      chain: [
        { order: 1, fullName: "Ramon Dela Cruz", state: "sentback", receivedDate: "07/14/2026", comment: "Please confirm the cost center before I approve." },
        { order: 2, fullName: "Grace Lim", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 32,000", payout: "Semi-monthly" },
        { component: "Internet allowance", amount: "PHP 1,500", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1004",
      offerId: "OFR-2026-1004",
      applicantName: "Carlo Mercado",
      jobTitle: "Workforce Analyst",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "35000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/02/2026",
      targetHire: "07/20/2026",
      offerCreationDate: "07/02/2026",
      offerExpiryDate: "07/16/2026",
      isRehire: true,
      hiringManager: "Karen Uy",
      createdBy: "Ana Reyes",
      recruiter: "Mike Johnson",
      requisitionId: "56012",
      location: "Santa Rosa",
      profitCenter: "TASKUSDATA",
      costCenter: "CC-4501",
      tier: "Tier 1",
      approvalStatus: "Approved",
      pendingHours: 0,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "approved", receivedDate: "07/02/2026", actionDate: "07/03/2026" },
        { order: 2, fullName: "Ramon Dela Cruz", state: "approved", receivedDate: "07/03/2026", actionDate: "07/05/2026", comment: "Rehire with strong prior record." },
        { order: 3, fullName: "Grace Lim", state: "approved", receivedDate: "07/05/2026", actionDate: "07/06/2026" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 35,000", payout: "Semi-monthly" },
        { component: "Rice allowance", amount: "PHP 2,000", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1005",
      offerId: "OFR-2026-1005",
      applicantName: "Diana Fajardo",
      jobTitle: "HR Generalist",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "38000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: true,
      initiated: "07/08/2026",
      targetHire: "07/25/2026",
      offerCreationDate: "07/08/2026",
      offerExpiryDate: "07/22/2026",
      isRehire: false,
      hiringManager: "Michael Chen",
      createdBy: "Joyce Mendoza",
      recruiter: "Sarah Chen",
      requisitionId: "56016",
      location: "Manila",
      profitCenter: "METAOPS",
      costCenter: "CC-4804",
      tier: "Tier 2",
      approvalStatus: "Rejected",
      pendingHours: 0,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "approved", receivedDate: "07/08/2026", actionDate: "07/09/2026" },
        { order: 2, fullName: "Victor Tan", state: "rejected", receivedDate: "07/09/2026", actionDate: "07/10/2026", comment: "Offer is outside the approved band for this tier. Please rework and resubmit." },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 38,000", payout: "Semi-monthly" },
      ],
    },
    {
      id: "oa-1006",
      offerId: "OFR-2026-1006",
      applicantName: "Nathan Torres",
      jobTitle: "IT Support Specialist",
      requestType: "Crossboarding",
      template: "Salaried / Non agent",
      targetedSalary: "30000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/18/2026",
      targetHire: "08/17/2026",
      offerCreationDate: "07/18/2026",
      offerExpiryDate: "08/01/2026",
      isRehire: false,
      hiringManager: "Karen Uy",
      createdBy: "Ana Reyes",
      recruiter: "Mike Johnson",
      requisitionId: "56017",
      location: "Cebu City",
      profitCenter: "ACCENTUREIT",
      costCenter: "CC-4602",
      tier: "Tier 1",
      approvalStatus: "Pending",
      pendingHours: 18,
      chain: [
        { order: 1, fullName: "Paolo Garcia", state: "delegated", receivedDate: "07/18/2026", comment: "Delegated by Liza Cruz (out of office)." },
        { order: 2, fullName: "Ramon Dela Cruz", state: "current", receivedDate: "07/19/2026" },
        { order: 3, fullName: "Grace Lim", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 30,000", payout: "Semi-monthly" },
        { component: "Shift differential", amount: "PHP 1,800", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1007",
      offerId: "OFR-2026-1007",
      applicantName: "Bianca Reyes",
      jobTitle: "Training Specialist",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "33000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/20/2026",
      targetHire: "08/24/2026",
      offerCreationDate: "07/20/2026",
      offerExpiryDate: "08/03/2026",
      isRehire: false,
      hiringManager: "Michael Chen",
      createdBy: "Joyce Mendoza",
      recruiter: "Sarah Chen",
      requisitionId: "56012",
      location: "Manila",
      profitCenter: "TASKUSDATA",
      costCenter: "CC-4804",
      tier: "Tier 2",
      approvalStatus: "Pending",
      pendingHours: 40,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "current", receivedDate: "07/20/2026" },
        { order: 2, fullName: "Grace Lim", state: "pending" },
        { order: 3, fullName: "Victor Tan", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 33,000", payout: "Semi-monthly" },
        { component: "Rice allowance", amount: "PHP 2,000", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1008",
      offerId: "OFR-2026-1008",
      applicantName: "Kevin Ocampo",
      jobTitle: "Real Time Analyst",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "31000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "07/06/2026",
      targetHire: "07/28/2026",
      offerCreationDate: "07/06/2026",
      offerExpiryDate: "07/20/2026",
      isRehire: false,
      hiringManager: "Karen Uy",
      createdBy: "Ana Reyes",
      recruiter: "Mike Johnson",
      requisitionId: "56010",
      location: "Iloilo",
      profitCenter: "METAOPS",
      costCenter: "CC-4501",
      tier: "Tier 1",
      approvalStatus: "Pending",
      pendingHours: 168,
      chain: [
        { order: 1, fullName: "Liza Cruz", state: "approved", receivedDate: "07/06/2026", actionDate: "07/07/2026" },
        { order: 2, fullName: "Ramon Dela Cruz", state: "approved", receivedDate: "07/07/2026", actionDate: "07/09/2026", comment: "Within band, endorsing." },
        { order: 3, fullName: "Victor Tan", state: "current", receivedDate: "07/09/2026" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 31,000", payout: "Semi-monthly" },
        { component: "Night differential", amount: "PHP 2,200", payout: "Monthly" },
      ],
    },
    {
      id: "oa-1009",
      offerId: "OFR-2026-1009",
      applicantName: "Patricia Lim",
      jobTitle: "Payroll Analyst",
      requestType: "Crossboarding",
      template: "Salaried / Non agent",
      targetedSalary: "36000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: false,
      initiated: "06/29/2026",
      targetHire: "07/15/2026",
      offerCreationDate: "06/29/2026",
      offerExpiryDate: "07/13/2026",
      isRehire: false,
      hiringManager: "Michael Chen",
      createdBy: "Joyce Mendoza",
      recruiter: "Sarah Chen",
      requisitionId: "56011",
      location: "Davao",
      profitCenter: "ACCENTUREIT",
      costCenter: "CC-4703",
      tier: "Tier 2",
      approvalStatus: "Approved",
      pendingHours: 0,
      chain: [
        { order: 1, fullName: "Ramon Dela Cruz", state: "approved", receivedDate: "06/29/2026", actionDate: "06/30/2026" },
        { order: 2, fullName: "Grace Lim", state: "approved", receivedDate: "06/30/2026", actionDate: "07/02/2026", comment: "Internal transfer aligned with career plan." },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 36,000", payout: "Semi-monthly" },
      ],
    },
    {
      id: "oa-1010",
      offerId: "OFR-2026-1010",
      applicantName: "Rodel Bautista",
      jobTitle: "Facilities Coordinator",
      requestType: "Offer Approval",
      template: "Salaried / Non agent",
      targetedSalary: "27000",
      currency: "PHP",
      payFrequency: "Semi-monthly",
      letterPayFrequency: "Monthly",
      outsideBand: true,
      initiated: "07/12/2026",
      targetHire: "08/05/2026",
      offerCreationDate: "07/12/2026",
      offerExpiryDate: "07/26/2026",
      isRehire: true,
      hiringManager: "Karen Uy",
      createdBy: "Ana Reyes",
      recruiter: "Mike Johnson",
      requisitionId: "56017",
      location: "Santa Rosa",
      profitCenter: "ACCENTUREIT",
      costCenter: "CC-4602",
      tier: "Tier 1",
      approvalStatus: "Rejected",
      pendingHours: 0,
      chain: [
        { order: 1, fullName: "Grace Lim", state: "rejected", receivedDate: "07/12/2026", actionDate: "07/14/2026", comment: "Position is on hold pending budget review for Q3." },
        { order: 2, fullName: "Victor Tan", state: "pending" },
      ],
      comp: [
        { component: "Base salary", amount: "PHP 27,000", payout: "Semi-monthly" },
        { component: "Transport allowance", amount: "PHP 1,200", payout: "Monthly" },
      ],
    },
  ];

  let inserted = 0;
  for (const row of rows) {
    if (existingOfferIds.has(row.offerId)) continue;
    await OfferApprovalStorage.create(row);
    inserted++;
  }
  if (inserted > 0) {
    console.log(`[seedOfferApprovals] Inserted ${inserted} offer approval examples`);
  }
}
