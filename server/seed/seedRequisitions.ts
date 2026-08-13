import { RequisitionStorage, db } from "../storage.js";
import {
  candidates as candidatesTable,
  requisitions as requisitionsTable,
} from "@workspace/db/schema";
import { and, eq, ne, or, isNull, inArray, notInArray } from "drizzle-orm";
import { normalizeRequisitionFields } from "./utils/requisitionFieldMappings.js";

const ALLOWED_REQ_STATUSES = ["Cancelled", "Closed", "Rejected", "Open", "Pending Approval"] as const;

export async function seedRequisitions() {
  const SEED_RESET = process.env.SEED_RESET === "1";

  // Idempotent fixup: requisition 56016's seed baseline was changed from
  // "Rejected" to "Open" in task #202, but the previously persisted row
  // still carries the old "Rejected" value because the seed only inserts
  // missing rows. Converge it here on every boot (no SEED_RESET needed).
  // Runs OUTSIDE the outer try/catch with its own console.error so any
  // failure surfaces instead of being silently swallowed, and ALWAYS logs
  // the affected count so idempotency is observable across restarts.
  try {
    const fixed56016 = await db
      .update(requisitionsTable)
      .set({ status: "Open", updatedAt: new Date() })
      .where(
        and(
          eq(requisitionsTable.requisitionId, "56016"),
          ne(requisitionsTable.status, "Open"),
        ),
      )
      .returning({ requisitionId: requisitionsTable.requisitionId });
    console.log(
      `Requisition 56016 status fixup: ${fixed56016.length} row(s) updated to Open.`,
    );
  } catch (err) {
    console.error("Requisition 56016 status fixup failed:", err);
  }

  // Idempotent profit-center backfill: no requisition row may render a
  // blank Profit Center. Rows whose client maps to a catalog profit center
  // are converged by normalizeRequisitionFields (also applied every boot by
  // backfillRequisitionFieldFormats); anything still blank after that —
  // e.g. UI-created rows with no client — falls back to the generic
  // 'OPERATIONS' (Services) catalog profit center. Runs on every boot.
  try {
    const blanks = await db
      .select()
      .from(requisitionsTable)
      .where(
        or(
          isNull(requisitionsTable.profitCenter),
          eq(requisitionsTable.profitCenter, ""),
        ),
      );
    let filled = 0;
    for (const row of blanks) {
      const normalized = normalizeRequisitionFields(
        row as Record<string, unknown>,
      );
      const pc =
        ((normalized as { profitCenter?: string }).profitCenter || "").trim() ||
        "OPERATIONS";
      await db
        .update(requisitionsTable)
        .set({ profitCenter: pc, updatedAt: new Date() })
        .where(eq(requisitionsTable.id, row.id));
      filled += 1;
    }
    console.log(
      `Requisition profit-center backfill: ${filled} blank row(s) filled.`,
    );
  } catch (err) {
    console.error("Requisition profit-center backfill failed:", err);
  }

  // Idempotent typology normalization by job title. The Agent/Hourly vs
  // Exempt (Salaried/Exempt) requisition typology is determined ENTIRELY by
  // job title: only the agent-track titles below may be Agent/Hourly; every
  // other title is Exempt. "Confidential" and "Contingent Worker" are
  // distinct requisition categories (not the hourly/salaried typology) and
  // are left untouched. Runs on every boot, OUTSIDE the early-return, so it
  // converges existing rows and re-applies after a SEED_RESET reseed.
  try {
    const AGENT_HOURLY_JOB_TITLES = [
      "Senior Agent Team Lead",
      "Agent Team Lead",
      "Agent",
      "Senior Agent",
      "Agent SME",
      "Senior Agent SME",
      "Agent Team Lead - Training",
      "Senior Agent Team Lead - Training",
    ];
    const PROTECTED_CATEGORIES = ["Confidential", "Contingent Worker"];

    const toAgent = await db
      .update(requisitionsTable)
      .set({ requisitionCategory: "Agent/Hourly", updatedAt: new Date() })
      .where(
        and(
          inArray(requisitionsTable.jobTitle, AGENT_HOURLY_JOB_TITLES),
          or(
            isNull(requisitionsTable.requisitionCategory),
            notInArray(requisitionsTable.requisitionCategory, PROTECTED_CATEGORIES),
          ),
          or(
            isNull(requisitionsTable.requisitionCategory),
            ne(requisitionsTable.requisitionCategory, "Agent/Hourly"),
          ),
        ),
      )
      .returning({ requisitionId: requisitionsTable.requisitionId });

    const toExempt = await db
      .update(requisitionsTable)
      .set({ requisitionCategory: "Exempt", updatedAt: new Date() })
      .where(
        and(
          notInArray(requisitionsTable.jobTitle, AGENT_HOURLY_JOB_TITLES),
          or(
            isNull(requisitionsTable.requisitionCategory),
            notInArray(requisitionsTable.requisitionCategory, PROTECTED_CATEGORIES),
          ),
          or(
            isNull(requisitionsTable.requisitionCategory),
            ne(requisitionsTable.requisitionCategory, "Exempt"),
          ),
        ),
      )
      .returning({ requisitionId: requisitionsTable.requisitionId });

    console.log(
      `Requisition typology normalization by job title: ${toAgent.length} → Agent/Hourly, ${toExempt.length} → Exempt.`,
    );
  } catch (err) {
    console.error("Requisition typology normalization failed:", err);
  }

  // Idempotent reconcile of the dedicated Approval-flow test requisitions
  // (56044/56045/56046). These exist solely so the "Pending Approval"
  // approval logic — current user (Sarah Johnson) as approver, status stays
  // Pending until ALL approve, hide approve/reject once she has acted — is
  // testable in BOTH dev and production. Unlike the rest of the seed (which
  // only inserts missing rows), these three are converged to their canonical
  // approval state on every boot so prior test runs / stale rows are reset to
  // a known starting point. Runs OUTSIDE the early-return so it always
  // applies. Not destructive to any other requisition.
  try {
    const TEST_REQ_IDS = ["56044", "56045", "56046"];
    const canonical = new Map(
      getBaselineRequisitions()
        .map(normalizeRequisitionFields)
        .filter((r: any) => TEST_REQ_IDS.includes(r.requisitionId))
        .map((r: any) => [r.requisitionId as string, r]),
    );
    for (const reqId of TEST_REQ_IDS) {
      const seedRow = canonical.get(reqId);
      if (!seedRow) continue;
      const existing = await RequisitionStorage.getByRequisitionId(reqId);
      if (!existing) {
        await RequisitionStorage.create(seedRow);
        console.log(`Approval test requisition ${reqId} created.`);
      } else {
        await RequisitionStorage.update(existing.id, {
          status: seedRow.status,
          approvals: seedRow.approvals,
        });
        console.log(`Approval test requisition ${reqId} reconciled.`);
      }
    }
  } catch (err) {
    console.error("Approval test requisition reconcile failed:", err);
  }

  try {
    console.log(
      `Seeding requisition data... (SEED_RESET=${SEED_RESET ? "1" : "0"})`,
    );

    // One-time cleanup: purge any persisted requisition whose `status` is
    // outside the allowed set. Gated behind SEED_RESET=1 so that normal
    // restarts never silently delete rows created/edited via the UI.
    if (SEED_RESET) {
      const invalidStatusRows = await db
        .delete(requisitionsTable)
        .where(
          notInArray(
            requisitionsTable.status,
            ALLOWED_REQ_STATUSES as unknown as string[],
          ),
        )
        .returning({
          id: requisitionsTable.id,
          requisitionId: requisitionsTable.requisitionId,
          status: requisitionsTable.status,
        });
      if (invalidStatusRows.length > 0) {
        console.log(
          `Removed ${invalidStatusRows.length} requisition(s) with invalid status: ${invalidStatusRows
            .map((r) => `${r.requisitionId}(${r.status})`)
            .join(", ")}`,
        );
      }
    }

    // Check if data already exists with expected count
    const existingReqs = await RequisitionStorage.getAll();

    // Detect legacy Req ID format (e.g. "REQ-2025-002"). When present, we
    // force a clean reseed so production converges onto the current numeric
    // format ("56001"-"56012"). Existing candidate records are preserved —
    // we remap their `requisitionId` references from each legacy value to
    // its new numeric equivalent (matched by position) before deleting the
    // old requisitions. Candidates whose requisitionId does not match any
    // known legacy value are left untouched.
    const hasLegacyFormat =
      existingReqs?.some((r) => (r.requisitionId ?? "").startsWith("REQ-")) ??
      false;

    // Detect rows that pre-date the Job Posting field backfill — any
    // requisition missing one or more of the dedicated Job Posting columns
    // (city/state/country/type/start/end). We trigger a clean reseed so
    // partially-populated rows also converge onto the fully-backfilled set.
    const missingJobPostingFields =
      existingReqs?.some(
        (r) =>
          !r.jobPostingCity ||
          !r.jobPostingState ||
          !r.jobPostingCountry ||
          !r.jobPostingType ||
          !r.jobPostingStartDate ||
          !r.jobPostingEndDate ||
          !r.postingStatus,
      ) ?? false;

    // Detect missing status coverage. The Requisitions Tracker should
    // always exhibit at least one row per allowed status (Open, Pending
    // Approval, Cancelled, Closed, Rejected). Posting status now defaults
    // to "Not Posted" for every seeded row — only a real publish action
    // through the Create Job Posting flow flips a row to Externally /
    // Internally Posted — so we no longer enforce coverage of those two
    // posting statuses in seed data.
    const presentStatuses = new Set(
      (existingReqs ?? []).map((r) => r.status ?? ''),
    );
    const missingStatusCoverage =
      !presentStatuses.has('Pending Approval') ||
      !presentStatuses.has('Cancelled') ||
      !presentStatuses.has('Closed') ||
      !presentStatuses.has('Rejected');

    // Detect stale seed rows where postingStatus is still "Externally Posted"
    // or "Internally Posted" from a previous seed version. Seed data should
    // always start as "Not Posted"; only the Create Job Posting flow flips a
    // row. If the majority of rows are still on the legacy non-"Not Posted"
    // values, the database holds stale seed data and we force a reseed.
    const nonNotPostedCount = (existingReqs ?? []).filter(
      (r) => r.postingStatus && r.postingStatus !== 'Not Posted',
    ).length;
    const hasLegacyPostingStatus =
      (existingReqs?.length ?? 0) >= 12 && nonNotPostedCount >= 12;

    // Detect rows that still use the legacy placeholder profit/cost
    // center codes (PC-001 / CC-CS-100 / etc.) or the previous "patched"
    // canonical values that don't exist in the real Foundation Objects
    // catalog (e.g. "Onsite - Davao, PHL", "Credit One", "Credit One -
    // Customer Service"). When detected, force a clean reseed so all rows
    // converge on the canonical values that match the catalog and the
    // Requisitions page filters.
    const hasLegacyProfitCenter =
      existingReqs?.some(
        (r) =>
          /^PC-\d+$/.test(r.profitCenter ?? '') ||
          /\s-\s/.test(r.profitCenter ?? '') ||
          /^(Onsite|Hybrid|WAH)\s*-\s/.test(r.location ?? '') ||
          (r.client ?? '') === 'Credit One' ||
          (r.client ?? '') === 'Verizon' ||
          (r.client ?? '') === 'T-Mobile' ||
          (r.client ?? '') === 'DIRECTV' ||
          (r.client ?? '') === 'Sprint' ||
          (r.client ?? '') === 'Comcast' ||
          (r.client ?? '') === 'Meta' ||
          (r.client ?? '') === 'Accenture' ||
          (r.client ?? '') === 'TaskUs',
      ) ?? false;

    // Detect rows that pre-date the Primary Recruiter / Primary Coordinator
    // backfill. The dropdowns on the Requisition Detail form source their
    // option lists from distinct values currently stored, so if no row has
    // a value for these new fields the dropdowns would be empty on a fresh
    // seed. Force a clean reseed when none of the existing rows have either.
    const missingPrimaryTeamMembers =
      (existingReqs?.length ?? 0) >= 18 &&
      (existingReqs ?? []).every(
        (r) =>
          !((r as { primaryRecruiter?: string | null }).primaryRecruiter ?? '').trim() &&
          !((r as { primaryCoordinator?: string | null }).primaryCoordinator ?? '').trim(),
      );

    // Idempotent baseline backfill: ensure every requisition in the
    // 56001-56018 baseline exists, regardless of the rest of the table.
    // This is what unblocks the Candidates/Hired columns when the
    // additional requisitions (56019+) have already been seeded but the
    // baseline rows that candidates reference are missing.
    //
    // Skipped when SEED_RESET=1 — the destructive reseed path below will
    // wipe and re-insert the full baseline, so backfilling here would
    // collide with the unique requisition_id constraint.
    const existingIdSet = new Set(
      (existingReqs ?? []).map((r) => r.requisitionId ?? ""),
    );
    const baseline = getBaselineRequisitions().map(normalizeRequisitionFields);
    const missingBaseline = SEED_RESET
      ? []
      : baseline.filter((r) => !existingIdSet.has(r.requisitionId));
    if (missingBaseline.length > 0) {
      console.log(
        `Backfilling ${missingBaseline.length} missing baseline requisition(s): ${missingBaseline
          .map((r) => r.requisitionId)
          .join(", ")}`,
      );
      for (const req of missingBaseline) {
        try {
          await RequisitionStorage.create(req);
        } catch (err) {
          console.error(
            `Failed to backfill requisition ${req.requisitionId}:`,
            err,
          );
        }
      }
    }

    if (
      existingReqs &&
      existingReqs.length >= 18 &&
      !hasLegacyFormat &&
      !missingJobPostingFields &&
      !hasLegacyProfitCenter &&
      !missingStatusCoverage &&
      !hasLegacyPostingStatus &&
      !missingPrimaryTeamMembers
    ) {
      console.log("Requisition data already seeded");
      return;
    }

    // Destructive drift recovery (legacy format detection, "incomplete data"
    // wipe, etc.) is gated behind SEED_RESET=1. Without the flag we keep
    // whatever the user has in the DB so UI-created requisitions are never
    // silently deleted on a normal restart.
    if (!SEED_RESET) {
      const reasons: string[] = [];
      if (hasLegacyFormat) reasons.push("legacy Req ID format");
      if (missingJobPostingFields) reasons.push("missing job posting fields");
      if (hasLegacyProfitCenter) reasons.push("legacy profit center / client values");
      if (missingStatusCoverage) reasons.push("missing status coverage");
      if (hasLegacyPostingStatus) reasons.push("legacy posting status");
      if (missingPrimaryTeamMembers) reasons.push("missing primary recruiter/coordinator");
      const lowCount = (existingReqs?.length ?? 0) < 18;
      if (lowCount) reasons.push(`row count ${existingReqs?.length ?? 0} < 18`);
      console.log(
        `Requisition seed drift detected (${reasons.join(", ") || "unknown"}); ` +
          `keeping existing rows. Re-run with SEED_RESET=1 to wipe and reseed.`,
      );
      return;
    }

    if (hasLegacyFormat) {
      console.log(
        "Legacy Req ID format detected (REQ-*); remapping candidate references and clearing requisitions...",
      );

      // Build mapping from legacy-only rows (sorted by requisitionId) so
      // mixed-format datasets don't produce unintended remaps.
      const legacyReqs = existingReqs
        .filter((r) => (r.requisitionId ?? "").startsWith("REQ-"))
        .sort((a, b) =>
          (a.requisitionId ?? "").localeCompare(b.requisitionId ?? ""),
        );
      const idMapping = new Map<string, string>();
      legacyReqs.forEach((r, idx) => {
        const legacyId = r.requisitionId ?? "";
        if (!legacyId) return;
        idMapping.set(legacyId, String(56001 + idx));
      });

      // Wrap remap + delete in a transaction so a mid-process failure
      // cannot leave candidates pointing at deleted requisitions.
      await db.transaction(async (tx) => {
        for (const [legacyId, newId] of idMapping) {
          await tx
            .update(candidatesTable)
            .set({ requisitionId: newId, updatedAt: new Date() })
            .where(eq(candidatesTable.requisitionId, legacyId));
        }
        for (const req of existingReqs) {
          await tx
            .delete(requisitionsTable)
            .where(eq(requisitionsTable.id, req.id));
        }
      });

      console.log(
        `Remapped candidate requisitionId references for ${idMapping.size} legacy requisition(s); ${existingReqs.length} old requisition rows removed.`,
      );
    } else if (existingReqs && existingReqs.length > 0) {
      console.log(
        `Incomplete requisition data (${existingReqs.length}/12), clearing and reseeding...`,
      );
      for (const req of existingReqs) {
        await RequisitionStorage.forceDelete(req.id);
      }
    }

    const requisitions = getBaselineRequisitions().map(normalizeRequisitionFields);
    for (const req of requisitions) {
      await RequisitionStorage.create(req);
    }

    console.log("Requisitions seeded successfully:", requisitions.length);
  } catch (error) {
    console.error("Error seeding requisitions:", error);
  }
}

function getBaselineRequisitions(): any[] {
  return [
      {
        id: `req-${Date.now()}-1`,
        requisitionId: "56001",
        client: "CREDIT ONE FINANCIAL",
        jobTitle: "Senior Agent",
        hiringManager: "Sarah Wilson",
        requisitionOwner: "Grace Garay",
        location: "Davao",
        numberOfOpenings: "5",
        candidates: "10",
        hired: "1",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Customer Service",
        profitCenter: "Credit One-CS",
        functionalArea: "Operations",
        functionalSubArea: "Support",
        costCenter: "Credit One-CS",
        targetHireDate: "2025-02-01",
        targetedSalary: "$45,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao",
        byod: "No",
        workShift: "Day Shift",
        trainer: "John Smith",
        languageRequirements: "Other",
        competencyIndicator: "Entry Level",
        minimumSalary: "$40,000",
        midPointSalary: "$45,000",
        maximumSalary: "$50,000",

        hiringManagerTeam: "Customer Service Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: "2025-01-15",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-02-10",
        trainingEndDate: "2025-03-10",
        programRequiresNesting: "Yes",

        createdAt: new Date("2025-01-05"),

        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-01-15",
        jobPostingEndDate: "2025-02-01",

        comments: [],
        approvals: [
          {
            approver: "Michael Chen",
            role: "VP of Operations",
            status: "Approved",
            date: "2025-01-10",
            comments: "Approved for immediate hiring",
          },
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Approved",
            date: "2025-01-12",
            comments: "Budget confirmed",
          },
        ],

        jobPostingHeader:
          "<h1>Bilingual Customer Service Agent - Davao, Philippines</h1>",
        jobPostingDescription: `
          <h2>About the Role</h2>
          <p>Credit One is seeking enthusiastic and customer-focused Bilingual Customer Service Agents to join our team in Davao, Philippines. As a Bilingual Agent, you will be the first point of contact for our clients, providing exceptional service and support in both English and Tagalog.</p>

          <h3>Position Details</h3>
          <ul>
            <li><strong>Location:</strong> Onsite at our Davao, Philippines office</li>
            <li><strong>Employment Type:</strong> Full-Time</li>
            <li><strong>Language Requirements:</strong> Other (English and Tagalog)</li>
          </ul>

          <h3>Key Responsibilities</h3>
          <ul>
            <li>Handle incoming customer inquiries via phone, email, and chat in both English and Tagalog</li>
            <li>Resolve customer issues efficiently and professionally</li>
            <li>Document all customer interactions accurately</li>
            <li>Meet or exceed performance metrics and KPIs</li>
            <li>Collaborate with team members to improve customer satisfaction</li>
            <li>Provide bilingual support to a diverse customer base</li>
          </ul>

          <h3>Requirements</h3>
          <ul>
            <li>High school diploma or equivalent</li>
            <li>Fluent in both English and Tagalog (written and verbal)</li>
            <li>Strong problem-solving and customer service abilities</li>
            <li>Computer proficiency and typing skills</li>
            <li>Ability to work in a fast-paced environment</li>
            <li>Available to work onsite at Davao office</li>
          </ul>

          <h3>What We Offer</h3>
          <ul>
            <li>Competitive salary: $40,000 - $50,000</li>
            <li>Comprehensive training program</li>
            <li>Onsite work at our Davao office with a supportive team</li>
            <li>Health benefits</li>
            <li>Career growth opportunities</li>
          </ul>
        `,
        jobPostingFooter:
          "<p><strong>Credit One is an Equal Opportunity Employer.</strong></p><p>We celebrate diversity and are committed to creating an inclusive environment for all employees.</p>",
      },
      {
        id: `req-${Date.now()}-2`,
        requisitionId: "56002",
        client: "CREDIT ONE FINANCIAL",
        jobTitle: "Senior Agent",
        hiringManager: "Robert Johnson",
        requisitionOwner: "Maria Rodriguez",
        location: "Clark 01",
        numberOfOpenings: "3",
        candidates: "11",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "Replacement",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Customer Service",
        profitCenter: "Credit One-CS",
        functionalArea: "Operations",
        functionalSubArea: "Support",
        costCenter: "Credit One-CS",
        targetHireDate: "2025-03-01",
        targetedSalary: "$48,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Clark 01",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Emily Davis",
        languageRequirements: "Other",
        competencyIndicator: "Entry Level",
        minimumSalary: "$42,000",
        midPointSalary: "$48,000",
        maximumSalary: "$55,000",

        hiringManagerTeam: "Inside Sales Team B",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "Onboarding Specialists",
        tier: "Tier 2",
        finalApprovalDate: "2025-01-20",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "Available",
        immigrationAssistance: "No",
        travelRequired: "Occasionally",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-03-10",
        trainingEndDate: "2025-04-10",
        programRequiresNesting: "No",

        createdAt: new Date("2025-01-08"),

        jobPostingCity: "Clark",
        jobPostingState: "Central Luzon",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-01-20",
        jobPostingEndDate: "2025-03-01",

        comments: [],
        approvals: [
          {
            approver: "David Lee",
            role: "Sales Director",
            status: "Approved",
            date: "2025-01-15",
            comments: "Critical hire for Q1 targets",
          },
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Pending",
            date: "2025-01-16",
            comments: "",
          },
        ],

        jobPostingHeader:
          "<h1>Bilingual Customer Service Agent - Clark, Philippines</h1>",
        jobPostingDescription: `
          <h2>About the Role</h2>
          <p>Credit One is seeking enthusiastic and customer-focused Bilingual Customer Service Agents to join our team in Clark, Philippines. As a Bilingual Agent, you will be the first point of contact for our clients, providing exceptional service and support in both English and Tagalog.</p>

          <h3>Position Details</h3>
          <ul>
            <li><strong>Location:</strong> Onsite at our Clark office</li>
            <li><strong>Employment Type:</strong> Full-Time</li>
            <li><strong>Language Requirements:</strong> Other (English and Tagalog)</li>
          </ul>

          <h3>Key Responsibilities</h3>
          <ul>
            <li>Handle incoming customer inquiries via phone, email, and chat in both English and Tagalog</li>
            <li>Resolve customer issues efficiently and professionally</li>
            <li>Document all customer interactions accurately</li>
            <li>Meet or exceed performance metrics and KPIs</li>
            <li>Collaborate with team members to improve customer satisfaction</li>
            <li>Provide bilingual support to a diverse customer base</li>
          </ul>

          <h3>Requirements</h3>
          <ul>
            <li>High school diploma or equivalent</li>
            <li>Fluent in both English and Tagalog (written and verbal)</li>
            <li>Strong problem-solving and customer service abilities</li>
            <li>Computer proficiency and typing skills</li>
            <li>Ability to work in a fast-paced environment</li>
            <li>Available to work onsite at Clark office</li>
          </ul>

          <h3>What We Offer</h3>
          <ul>
            <li>Competitive salary: $42,000 - $55,000</li>
            <li>Comprehensive training program</li>
            <li>Onsite work at our Clark office with a supportive team</li>
            <li>Health benefits</li>
            <li>Career growth opportunities</li>
          </ul>
        `,
        jobPostingFooter:
          "<p><strong>Credit One is an Equal Opportunity Employer.</strong></p><p>We celebrate diversity and are committed to creating an inclusive environment for all employees.</p>",
      },
      {
        id: `req-${Date.now()}-3`,
        requisitionId: "56003",
        client: "MEDIA TECH",
        jobTitle: "Technical Support Specialist",
        hiringManager: "Michael Chen",
        requisitionOwner: "Grace Garay",
        location: "Fairview",
        numberOfOpenings: "8",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Exempt",
        requisitionType: "Growth- Ramp",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Technology",
        profitCenter: "AT&T",
        functionalArea: "IT Support",
        functionalSubArea: "Technical",
        costCenter: "AT&T",
        targetHireDate: "2025-04-01",
        targetedSalary: "₱30,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Overnight Shift",
        trainer: "David Park",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "₱25,000",
        midPointSalary: "₱30,000",
        maximumSalary: "₱38,000",
        hiringManagerTeam: "Tech Support Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: "2025-02-01",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-04-15",
        trainingEndDate: "2025-05-15",
        programRequiresNesting: "Yes",
        createdAt: new Date("2025-01-10"),
        jobPostingCity: "BGC",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-01",
        jobPostingEndDate: "2025-04-01",
        comments: [],
        approvals: [
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Approved",
            date: "2025-01-28",
            comments: "Approved for ramp",
          },
          {
            approver: "Michael Chen",
            role: "VP of Operations",
            status: "Approved",
            date: "2025-01-29",
            comments: "Headcount confirmed",
          },
          {
            approver: "Robert Johnson",
            role: "Finance Director",
            status: "Pending",
            date: "2025-01-30",
            comments: "",
          },
        ],
        jobPostingHeader:
          "<h1>Technical Support Specialist - BGC, Philippines</h1>",
        jobPostingDescription:
          "<p>AT&T is looking for Technical Support Specialists for our BGC office.</p>",
        jobPostingFooter:
          "<p><strong>AT&T is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-4`,
        requisitionId: "56004",
        client: "VERIZON",
        jobTitle: "Senior Agent",
        hiringManager: "Lisa Thompson",
        requisitionOwner: "Maria Rodriguez",
        location: "Davao",
        numberOfOpenings: "10",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "Attrition Replacement",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Financial Services",
        profitCenter: "Verizon-Coll",
        functionalArea: "Collections",
        functionalSubArea: "Recovery",
        costCenter: "Verizon-Coll",
        targetHireDate: "2025-05-01",
        targetedSalary: "₱22,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao",
        byod: "No",
        workShift: "Evening Shift",
        trainer: "Anna Reyes",
        languageRequirements: "English",
        competencyIndicator: "Entry Level",
        minimumSalary: "₱18,000",
        midPointSalary: "₱22,000",
        maximumSalary: "₱28,000",
        hiringManagerTeam: "Collections Team B",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "Onboarding Specialists",
        tier: "Tier 1",
        finalApprovalDate: "2025-02-10",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-05-10",
        trainingEndDate: "2025-06-10",
        programRequiresNesting: "No",
        createdAt: new Date("2025-01-12"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-10",
        jobPostingEndDate: "2025-05-01",
        comments: [],
        approvals: [
          {
            approver: "David Lee",
            role: "Sales Director",
            status: "Approved",
            date: "2025-02-05",
            comments: "Approved",
          },
        ],
        jobPostingHeader: "<h1>Collections Agent - Davao, Philippines</h1>",
        jobPostingDescription:
          "<p>Verizon is seeking Collections Agents for our Davao office.</p>",
        jobPostingFooter:
          "<p><strong>Verizon is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-5`,
        requisitionId: "56005",
        client: "T-MOBILE",
        jobTitle: "Customer Care Representative",
        hiringManager: "Amanda Foster",
        requisitionOwner: "Grace Garay",
        location: "Davao 02",
        numberOfOpenings: "15",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "Growth- Urgent",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Telecommunications",
        profitCenter: "T-Mobile-CC",
        functionalArea: "Operations",
        functionalSubArea: "Customer Care",
        costCenter: "T-Mobile-CC",
        targetHireDate: "2025-03-15",
        targetedSalary: "₱20,000/mo",
        workInOffice: "No",
        isHybrid: "No",
        onsiteAtLocation: "",
        byod: "Yes",
        workShift: "Day Shift",
        trainer: "Kevin Santos",
        languageRequirements: "English",
        competencyIndicator: "Entry Level",
        minimumSalary: "₱17,000",
        midPointSalary: "$20,000",
        maximumSalary: "₱25,000",
        hiringManagerTeam: "Customer Care Team C",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: "2025-01-25",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-03-25",
        trainingEndDate: "2025-04-25",
        programRequiresNesting: "Yes",
        createdAt: new Date("2025-01-15"),
        jobPostingCity: "Remote",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-01-25",
        jobPostingEndDate: "2025-03-15",
        comments: [],
        approvals: [
          {
            approver: "Michael Chen",
            role: "VP of Operations",
            status: "Approved",
            date: "2025-01-22",
            comments: "Urgent hire",
          },
        ],
        jobPostingHeader:
          "<h1>Customer Care Representative - Work at Home, Philippines</h1>",
        jobPostingDescription:
          "<p>T-Mobile is seeking Customer Care Representatives for a work-at-home position.</p>",
        jobPostingFooter:
          "<p><strong>T-Mobile is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-6`,
        requisitionId: "56006",
        client: "MEDIA TECH",
        jobTitle: "Sales Representative",
        hiringManager: "Carlos Ramirez",
        requisitionOwner: "Maria Rodriguez",
        location: "Plano 07",
        numberOfOpenings: "6",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Exempt",
        requisitionType: "Career Advancement - Urgent",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Sales",
        profitCenter: "DTV - ESP",
        functionalArea: "Sales",
        functionalSubArea: "Outbound",
        costCenter: "DTV - ESP",
        targetHireDate: "2025-04-15",
        targetedSalary: "$36,000/yr",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "San Antonio",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Marcus Brown",
        languageRequirements: "Spanish/English",
        competencyIndicator: "Entry Level",
        minimumSalary: "$32,000",
        midPointSalary: "$36,000",
        maximumSalary: "$42,000",
        hiringManagerTeam: "Sales Team D",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "Onboarding Specialists",
        tier: "Tier 2",
        finalApprovalDate: "2025-02-15",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "Available",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-04-20",
        trainingEndDate: "2025-05-20",
        programRequiresNesting: "No",
        createdAt: new Date("2025-01-18"),
        jobPostingCity: "San Antonio",
        jobPostingState: "TX",
        jobPostingCountry: "United States",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-15",
        jobPostingEndDate: "2025-04-15",
        comments: [],
        approvals: [
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Approved",
            date: "2025-02-10",
            comments: "Approved for career advancement",
          },
        ],
        jobPostingHeader: "<h1>Sales Representative - San Antonio, TX</h1>",
        jobPostingDescription:
          "<p>DIRECTV is seeking Sales Representatives for our San Antonio office.</p>",
        jobPostingFooter:
          "<p><strong>DIRECTV is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-7`,
        requisitionId: "56007",
        client: "SPRINT",
        jobTitle: "Quality Analyst",
        hiringManager: "Patricia Nguyen",
        requisitionOwner: "Grace Garay",
        location: "Clark 01",
        numberOfOpenings: "3",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Exempt",
        requisitionType: "Other - Urgent",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Quality Assurance",
        profitCenter: "Sprint-QA",
        functionalArea: "Quality",
        functionalSubArea: "Monitoring",
        costCenter: "Sprint-QA",
        targetHireDate: "2025-05-15",
        targetedSalary: "₱35,000/mo",
        workInOffice: "Yes",
        isHybrid: "Yes",
        onsiteAtLocation: "Clark",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Rachel Lim",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "₱30,000",
        midPointSalary: "₱35,000",
        maximumSalary: "₱42,000",
        hiringManagerTeam: "QA Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: "2025-02-20",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-05-20",
        trainingEndDate: "2025-06-20",
        programRequiresNesting: "No",
        createdAt: new Date("2025-01-22"),
        jobPostingCity: "Clark",
        jobPostingState: "Central Luzon",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-20",
        jobPostingEndDate: "2025-05-15",
        comments: [],
        approvals: [
          {
            approver: "David Lee",
            role: "Sales Director",
            status: "Approved",
            date: "2025-02-18",
            comments: "Approved",
          },
        ],
        jobPostingHeader: "<h1>Quality Analyst - Clark, Philippines</h1>",
        jobPostingDescription:
          "<p>Sprint is seeking Quality Analysts for our Clark office.</p>",
        jobPostingFooter:
          "<p><strong>Sprint is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-8`,
        requisitionId: "56008",
        client: "COMCAST",
        jobTitle: "Workforce Management Analyst",
        hiringManager: "Daniel Kim",
        requisitionOwner: "Maria Rodriguez",
        location: "Fairview",
        numberOfOpenings: "2",
        candidates: "10",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Exempt",
        requisitionType: "Attrition Replacement - Urgent",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Operations",
        profitCenter: "Comcast-WFM",
        functionalArea: "Workforce Management",
        functionalSubArea: "Scheduling",
        costCenter: "Comcast-WFM",
        targetHireDate: "2025-04-01",
        targetedSalary: "₱40,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Quezon City",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Michelle Cruz",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "₱35,000",
        midPointSalary: "₱40,000",
        maximumSalary: "₱48,000",
        hiringManagerTeam: "WFM Team A",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "Onboarding Specialists",
        tier: "Tier 3",
        finalApprovalDate: "2025-02-25",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "Occasionally",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-04-10",
        trainingEndDate: "2025-05-10",
        programRequiresNesting: "No",
        createdAt: new Date("2025-01-25"),
        jobPostingCity: "Quezon City",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-25",
        jobPostingEndDate: "2025-04-01",
        comments: [],
        approvals: [
          {
            approver: "Michael Chen",
            role: "VP of Operations",
            status: "Approved",
            date: "2025-02-22",
            comments: "Critical replacement",
          },
        ],
        jobPostingHeader:
          "<h1>Workforce Management Analyst - Quezon City, Philippines</h1>",
        jobPostingDescription:
          "<p>Comcast is seeking WFM Analysts for our Quezon City office.</p>",
        jobPostingFooter:
          "<p><strong>Comcast is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-9`,
        requisitionId: "56009",
        client: "GOOGLE",
        jobTitle: "Senior Program Manager",
        hiringManager: "Jennifer Park",
        requisitionOwner: "Grace Garay",
        location: "Fairview",
        numberOfOpenings: "1",
        candidates: "0",
        hired: "0",
        posting: "Internal",
        postingStatus: "Not Posted",
        status: "Open",
        isConfidential: true,
        requisitionCategory: "Confidential",
        requisitionType: "Career Advancement",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Program Management",
        profitCenter: "Google",
        functionalArea: "Program Management",
        functionalSubArea: "Strategy",
        costCenter: "Google",
        targetHireDate: "2025-04-15",
        targetedSalary: "$95,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Day Shift",
        trainer: "N/A",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "$85,000",
        midPointSalary: "$95,000",
        maximumSalary: "$110,000",
        hiringManagerTeam: "Program Management Office",
        primaryRecruiter: "Sarah Johnson",
        recruitingTeam: "Executive Recruiting",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 3",
        finalApprovalDate: "2025-03-01",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "Yes",
        relocationAssistance: "Yes",
        immigrationAssistance: "No",
        travelRequired: "Yes",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        slaTarget: "60",
        createdAt: new Date("2025-03-01"),
        jobPostingCity: "BGC",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "Internal",
        jobPostingStartDate: "2025-03-01",
        jobPostingEndDate: "2025-04-15",
        comments: [],
        approvals: [
          {
            approver: "Jennifer Park",
            role: "VP of Programs",
            status: "Approved",
            date: "2025-03-05",
            comments: "Strategic hire",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-10`,
        requisitionId: "56010",
        client: "META",
        jobTitle: "Director of Operations",
        hiringManager: "David Chang",
        requisitionOwner: "Maria Rodriguez",
        location: "Plano 07",
        numberOfOpenings: "1",
        candidates: "0",
        hired: "0",
        posting: "Internal",
        postingStatus: "Not Posted",
        status: "Open",
        isConfidential: true,
        requisitionCategory: "Confidential",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Operations",
        profitCenter: "Meta-Ops",
        functionalArea: "Executive Leadership",
        functionalSubArea: "Operations",
        costCenter: "Meta-Ops",
        targetHireDate: "2025-05-01",
        targetedSalary: "$120,000",
        workInOffice: "Yes",
        isHybrid: "Yes",
        onsiteAtLocation: "San Antonio",
        byod: "No",
        workShift: "Day Shift",
        trainer: "N/A",
        languageRequirements: "English",
        competencyIndicator: "Expert",
        minimumSalary: "$110,000",
        midPointSalary: "$120,000",
        maximumSalary: "$140,000",
        hiringManagerTeam: "Executive Team",
        primaryRecruiter: "Sarah Johnson",
        recruitingTeam: "Executive Recruiting",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 3",
        finalApprovalDate: "2025-03-15",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "Yes",
        relocationAssistance: "Yes",
        immigrationAssistance: "Yes",
        travelRequired: "Yes",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        slaTarget: "90",
        createdAt: new Date("2025-03-10"),
        jobPostingCity: "San Antonio",
        jobPostingState: "TX",
        jobPostingCountry: "United States",
        jobPostingType: "Internal",
        jobPostingStartDate: "2025-03-15",
        jobPostingEndDate: "2025-05-01",
        comments: [],
        approvals: [
          {
            approver: "David Chang",
            role: "SVP of Operations",
            status: "Approved",
            date: "2025-03-12",
            comments: "Executive leadership role",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-11`,
        requisitionId: "56011",
        client: "ACCENTURE",
        jobTitle: "IT Project Contractor",
        hiringManager: "Thomas Wright",
        requisitionOwner: "Grace Garay",
        location: "Fairview",
        numberOfOpenings: "4",
        candidates: "5",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Contingent Worker",
        requisitionType: "New Position",
        employeeClass: "Contractor",
        legalEntity: "TechCorp Inc.",
        vertical: "Information Technology",
        profitCenter: "Accenture-IT",
        functionalArea: "IT Services",
        functionalSubArea: "Project Management",
        costCenter: "Accenture-IT",
        targetHireDate: "2025-04-15",
        targetedSalary: "₱80,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Angela Torres",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "₱70,000/mo",
        midPointSalary: "₱80,000/mo",
        maximumSalary: "₱95,000/mo",
        hiringManagerTeam: "IT Projects Team",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: "2025-03-20",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-04-20",
        trainingEndDate: "2025-05-05",
        programRequiresNesting: "No",
        slaTarget: "85",
        createdAt: new Date("2025-03-15"),
        jobPostingCity: "BGC Taguig",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-03-20",
        jobPostingEndDate: "2025-04-15",
        comments: [],
        approvals: [
          {
            approver: "Thomas Wright",
            role: "IT Director",
            status: "Approved",
            date: "2025-03-18",
            comments: "Approved for SOW project staffing",
          },
        ],
        jobPostingHeader:
          "<h1>IT Project Contractor - BGC Taguig, Philippines</h1>",
        jobPostingDescription:
          "<h2>About the Role</h2><p>We are seeking experienced IT Project Contractors to support a major digital transformation initiative. This is a contract-based engagement for 6 months with potential extension.</p><h3>Key Responsibilities</h3><ul><li>Manage IT project deliverables and timelines</li><li>Coordinate with cross-functional teams</li><li>Prepare project status reports and documentation</li></ul>",
        jobPostingFooter:
          "<p><strong>Accenture is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-12`,
        requisitionId: "56012",
        client: "TASKUS",
        jobTitle: "Temp Data Entry Specialist",
        hiringManager: "Rebecca Santos",
        requisitionOwner: "Maria Rodriguez",
        location: "Davao 02",
        numberOfOpenings: "8",
        candidates: "4",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Contingent Worker",
        requisitionType: "New Position",
        employeeClass: "Temporary",
        legalEntity: "Global Services LLC",
        vertical: "Data Processing",
        profitCenter: "TaskUs-Data",
        functionalArea: "Operations",
        functionalSubArea: "Data Services",
        costCenter: "TaskUs-Data",
        targetHireDate: "2025-05-01",
        targetedSalary: "₱25,000/mo",
        workInOffice: "No",
        isHybrid: "No",
        onsiteAtLocation: "N/A",
        byod: "Yes",
        workShift: "Mid Shift",
        trainer: "Kevin Lim",
        languageRequirements: "English",
        competencyIndicator: "Entry Level",
        minimumSalary: "₱20,000/mo",
        midPointSalary: "₱25,000/mo",
        maximumSalary: "₱30,000/mo",
        hiringManagerTeam: "Data Services Team",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: "2025-04-01",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "No",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "No",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-05-05",
        trainingEndDate: "2025-05-15",
        programRequiresNesting: "No",
        slaTarget: "80",
        createdAt: new Date("2025-03-25"),
        jobPostingCity: "Remote",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-04-01",
        jobPostingEndDate: "2025-05-01",
        comments: [],
        approvals: [
          {
            approver: "Rebecca Santos",
            role: "Operations Manager",
            status: "Approved",
            date: "2025-03-28",
            comments: "Approved for seasonal data entry project",
          },
        ],
        jobPostingHeader:
          "<h1>Temp Data Entry Specialist - Work at Home, Philippines</h1>",
        jobPostingDescription:
          "<h2>About the Role</h2><p>TaskUs is looking for Temporary Data Entry Specialists for a 3-month engagement supporting a large-scale data migration project. Work from home setup provided.</p><h3>Key Responsibilities</h3><ul><li>Accurate and timely data entry and validation</li><li>Quality checks on processed records</li><li>Meet daily volume targets</li></ul>",
        jobPostingFooter:
          "<p><strong>TaskUs is an Equal Opportunity Employer.</strong></p>",
      },
      // ===========================================================
      // Coverage rows: ensure the Requisitions Tracker shows every
      // status (Pending Approval / Cancelled / Closed / Rejected)
      // and the "Not Posted" posting status alongside the existing
      // "Open" + Externally/Internally Posted rows above.
      // ===========================================================
      {
        id: `req-${Date.now()}-13`,
        requisitionId: "56013",
        client: "CREDIT ONE FINANCIAL",
        jobTitle: "Senior Customer Service Agent",
        hiringManager: "Sarah Wilson",
        requisitionOwner: "Grace Garay",
        location: "Davao",
        numberOfOpenings: "2",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Pending Approval",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Customer Service",
        profitCenter: "Credit One-CS",
        functionalArea: "Operations",
        functionalSubArea: "Support",
        costCenter: "Credit One-CS",
        targetHireDate: "2025-06-01",
        targetedSalary: "$50,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao",
        byod: "No",
        workShift: "Day Shift",
        trainer: "John Smith",
        languageRequirements: "Other",
        competencyIndicator: "Intermediate",
        minimumSalary: "$45,000",
        midPointSalary: "$50,000",
        maximumSalary: "$58,000",
        hiringManagerTeam: "Customer Service Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "Yes",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-06-10",
        trainingEndDate: "2025-07-10",
        programRequiresNesting: "Yes",
        createdAt: new Date("2025-04-15"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        approvals: [
          {
            approver: "Michael Chen",
            role: "VP of Operations",
            status: "Pending",
            date: "",
            comments: "Awaiting final approval before posting",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-14`,
        requisitionId: "56014",
        client: "MEDIA TECH",
        jobTitle: "Network Operations Engineer",
        hiringManager: "Michael Chen",
        requisitionOwner: "Maria Rodriguez",
        location: "BGC Taguig",
        numberOfOpenings: "1",
        candidates: "3",
        hired: "0",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Cancelled",
        requisitionCategory: "Exempt",
        requisitionType: "Growth- Ramp",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Technology",
        profitCenter: "AT&T",
        functionalArea: "IT Support",
        functionalSubArea: "Network",
        costCenter: "AT&T",
        targetHireDate: "2025-04-15",
        targetedSalary: "₱75,000/mo",
        workInOffice: "Yes",
        isHybrid: "Yes",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Day Shift",
        trainer: "David Park",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "₱65,000",
        midPointSalary: "₱75,000",
        maximumSalary: "₱90,000",
        hiringManagerTeam: "Tech Support Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: "2025-02-10",
        closeDate: "2025-03-20",
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "Occasionally",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2025-02-01"),
        jobPostingCity: "BGC",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-02-15",
        jobPostingEndDate: "2025-03-20",
        comments: [],
        approvals: [
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Approved",
            date: "2025-02-08",
            comments: "Cancelled — budget reallocated to Q3",
          },
        ],
        jobPostingHeader:
          "<h1>Network Operations Engineer - BGC, Philippines</h1>",
        jobPostingDescription:
          "<p>AT&T was seeking Network Operations Engineers for its BGC office. This requisition has been cancelled.</p>",
        jobPostingFooter:
          "<p><strong>AT&T is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-15`,
        requisitionId: "56015",
        client: "VERIZON",
        jobTitle: "Inbound Sales Representative",
        hiringManager: "Lisa Thompson",
        requisitionOwner: "Grace Garay",
        location: "Clark 01",
        numberOfOpenings: "5",
        candidates: "12",
        hired: "5",
        posting: "Published",
        postingStatus: "Not Posted",
        status: "Closed",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "Replacement",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Telecommunications",
        profitCenter: "Verizon-Coll",
        functionalArea: "Sales",
        functionalSubArea: "Inbound",
        costCenter: "Verizon-Coll",
        targetHireDate: "2025-02-15",
        targetedSalary: "₱24,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Clark 01",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Anna Reyes",
        languageRequirements: "English",
        competencyIndicator: "Entry Level",
        minimumSalary: "₱20,000",
        midPointSalary: "₱24,000",
        maximumSalary: "₱30,000",
        hiringManagerTeam: "Sales Team A",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "Onboarding Specialists",
        tier: "Tier 1",
        finalApprovalDate: "2025-01-08",
        closeDate: "2025-03-05",
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        trainingStartDate: "2025-02-20",
        trainingEndDate: "2025-03-20",
        programRequiresNesting: "No",
        createdAt: new Date("2025-01-02"),
        jobPostingCity: "Clark",
        jobPostingState: "Central Luzon",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "2025-01-15",
        jobPostingEndDate: "2025-02-15",
        comments: [],
        approvals: [
          {
            approver: "David Lee",
            role: "Sales Director",
            status: "Approved",
            date: "2025-01-05",
            comments: "Closed — all openings filled ahead of target",
          },
        ],
        jobPostingHeader:
          "<h1>Inbound Sales Representative - Clark, Philippines</h1>",
        jobPostingDescription:
          "<p>Verizon hired Inbound Sales Representatives for its Clark office. This requisition is now closed.</p>",
        jobPostingFooter:
          "<p><strong>Verizon is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-16`,
        requisitionId: "56016",
        client: "META",
        jobTitle: "Confidential Strategic Hire",
        hiringManager: "Maria Rodriguez",
        requisitionOwner: "Maria Rodriguez",
        location: "BGC Taguig",
        numberOfOpenings: "1",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Confidential",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Technology",
        profitCenter: "Meta-Eng",
        functionalArea: "Operations",
        functionalSubArea: "Strategic Initiatives",
        costCenter: "Meta-Eng",
        targetHireDate: "2025-05-01",
        targetedSalary: "₱180,000/mo",
        workInOffice: "Yes",
        isHybrid: "Yes",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Day Shift",
        trainer: "TBD",
        languageRequirements: "English",
        competencyIndicator: "Expert",
        minimumSalary: "₱150,000",
        midPointSalary: "₱180,000",
        maximumSalary: "₱220,000",
        hiringManagerTeam: "Executive Office",
        primaryRecruiter: "Mike Davis",
        recruitingTeam: "Executive Search",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "Yes",
        relocationAssistance: "Available",
        immigrationAssistance: "Available",
        travelRequired: "Frequently",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        isConfidential: true,
        createdAt: new Date("2025-03-20"),
        jobPostingCity: "BGC",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        approvals: [],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-17`,
        requisitionId: "56017",
        client: "ACCENTURE",
        jobTitle: "Contract QA Analyst",
        hiringManager: "Robert Johnson",
        requisitionOwner: "Grace Garay",
        location: "Davao 02",
        numberOfOpenings: "4",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Pending Approval",
        requisitionCategory: "Contingent Worker",
        requisitionType: "New Position",
        employeeClass: "Temporary",
        legalEntity: "Global Services LLC",
        vertical: "Technology",
        profitCenter: "Accenture-IT",
        functionalArea: "Quality Assurance",
        functionalSubArea: "Manual QA",
        costCenter: "Accenture-IT",
        targetHireDate: "2025-07-15",
        targetedSalary: "₱45,000/mo",
        workInOffice: "No",
        isHybrid: "Yes",
        onsiteAtLocation: "Davao 02",
        byod: "Yes",
        workShift: "Day Shift",
        trainer: "Kevin Lim",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "₱40,000",
        midPointSalary: "₱45,000",
        maximumSalary: "₱55,000",
        hiringManagerTeam: "QA Team",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2025-04-20"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        approvals: [
          {
            approver: "Rebecca Santos",
            role: "Operations Manager",
            status: "Pending",
            date: "",
            comments: "Awaiting budget approval for Q3 contractor pool",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-18`,
        requisitionId: "56018",
        client: "T-MOBILE",
        jobTitle: "Operations Team Lead",
        hiringManager: "Amanda Foster",
        requisitionOwner: "Maria Rodriguez",
        location: "Davao 02",
        numberOfOpenings: "1",
        candidates: "4",
        hired: "1",
        posting: "Internal",
        postingStatus: "Not Posted",
        status: "Closed",
        requisitionCategory: "Exempt",
        requisitionType: "Replacement",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Telecommunications",
        profitCenter: "T-Mobile-CC",
        functionalArea: "Operations",
        functionalSubArea: "Team Leadership",
        costCenter: "T-Mobile-CC",
        targetHireDate: "2025-03-01",
        targetedSalary: "₱60,000/mo",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao 02",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Kevin Santos",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "₱52,000",
        midPointSalary: "₱60,000",
        maximumSalary: "₱72,000",
        hiringManagerTeam: "Customer Care Team C",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: "2025-01-25",
        closeDate: "2025-03-12",
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "Yes",
        willHaveDirectReports: "Yes",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "Occasionally",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "2025-03-15",
        trainingEndDate: "2025-04-15",
        programRequiresNesting: "Yes",
        createdAt: new Date("2025-01-15"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "Internal",
        jobPostingStartDate: "2025-02-01",
        jobPostingEndDate: "2025-03-01",
        comments: [],
        approvals: [
          {
            approver: "Jennifer Martinez",
            role: "HR Director",
            status: "Approved",
            date: "2025-01-22",
            comments: "Closed — internal promotion finalized",
          },
        ],
        jobPostingHeader:
          "<h1>Operations Team Lead - Davao 02 (Internal)</h1>",
        jobPostingDescription:
          "<p>T-Mobile filled this role through an internal promotion. Requisition closed.</p>",
        jobPostingFooter:
          "<p><strong>T-Mobile is an Equal Opportunity Employer.</strong></p>",
      },
      {
        id: `req-${Date.now()}-42`,
        requisitionId: "56042",
        client: "STRIPE",
        jobTitle: "Confidential Strategy Lead",
        hiringManager: "Olivia Bennett",
        requisitionOwner: "Grace Garay",
        location: "BGC Taguig",
        numberOfOpenings: "1",
        candidates: "0",
        hired: "0",
        posting: "Internal",
        postingStatus: "Not Posted",
        status: "Open",
        isConfidential: true,
        requisitionCategory: "Confidential",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Strategy",
        profitCenter: "Stripe",
        functionalArea: "Strategy",
        functionalSubArea: "Corporate Strategy",
        costCenter: "Stripe",
        targetHireDate: "2026-08-01",
        targetedSalary: "$120,000",
        workInOffice: "Yes",
        isHybrid: "Yes",
        onsiteAtLocation: "BGC Taguig",
        byod: "No",
        workShift: "Day Shift",
        trainer: "N/A",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "$105,000",
        midPointSalary: "$120,000",
        maximumSalary: "$140,000",
        hiringManagerTeam: "Strategy Office",
        primaryRecruiter: "Sarah Johnson",
        recruitingTeam: "Executive Recruiting",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 3",
        finalApprovalDate: "2026-05-10",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "Yes",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "Yes",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "No",
        slaTarget: "60",
        createdAt: new Date("2026-05-10"),
        jobPostingCity: "BGC",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "Internal",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        approvals: [
          {
            approver: "Olivia Bennett",
            role: "Chief Strategy Officer",
            status: "Approved",
            date: "2026-05-10",
            comments: "Confidential strategic hire",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-43`,
        requisitionId: "56043",
        client: "ACCENTURE",
        jobTitle: "Contract DevOps Engineer",
        hiringManager: "Robert Johnson",
        requisitionOwner: "Maria Rodriguez",
        location: "Manila",
        numberOfOpenings: "2",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Open",
        requisitionCategory: "Contingent Worker",
        requisitionType: "New Position",
        employeeClass: "Temporary",
        legalEntity: "Global Services LLC",
        vertical: "Technology",
        profitCenter: "Accenture-IT",
        functionalArea: "Information Technology",
        functionalSubArea: "DevOps",
        costCenter: "Accenture-IT",
        targetHireDate: "2026-09-01",
        targetedSalary: "₱70,000/mo",
        workInOffice: "No",
        isHybrid: "Yes",
        onsiteAtLocation: "Manila",
        byod: "Yes",
        workShift: "Day Shift",
        trainer: "Kevin Lim",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "₱60,000",
        midPointSalary: "₱70,000",
        maximumSalary: "₱85,000",
        hiringManagerTeam: "DevOps Team",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: "2026-05-12",
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "No",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2026-05-12"),
        jobPostingCity: "Manila",
        jobPostingState: "Metro Manila",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        approvals: [
          {
            approver: "Rebecca Santos",
            role: "Operations Manager",
            status: "Approved",
            date: "2026-05-12",
            comments: "Approved contractor pool expansion",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      // ===========================================================
      // Approval-flow test rows (Sarah Johnson = current logged-in
      // user). These exercise the "stay Pending until ALL approve",
      // "flip to Open when Sarah is the last approver", and
      // "hide approve/reject once Sarah has acted" behaviors in
      // production without depending on hand-created data.
      // ===========================================================
      {
        id: `req-${Date.now()}-44`,
        requisitionId: "56044",
        client: "CREDIT ONE FINANCIAL",
        jobTitle: "Customer Success Specialist",
        hiringManager: "Sarah Johnson",
        requisitionOwner: "Grace Garay",
        location: "Davao",
        numberOfOpenings: "3",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Pending Approval",
        requisitionCategory: "Agent/Hourly",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Customer Service",
        profitCenter: "Credit One-CS",
        functionalArea: "Operations",
        functionalSubArea: "Support",
        costCenter: "Credit One-CS",
        targetHireDate: "2026-08-01",
        targetedSalary: "$48,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao",
        byod: "No",
        workShift: "Day Shift",
        trainer: "John Smith",
        languageRequirements: "English",
        competencyIndicator: "Intermediate",
        minimumSalary: "$44,000",
        midPointSalary: "$48,000",
        maximumSalary: "$54,000",
        hiringManagerTeam: "Customer Service Team A",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 1",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2026-05-20"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        // Sarah + two others all pending → after Sarah approves, the
        // requisition must STAY "Pending Approval".
        approvals: [
          {
            approver: "Sarah Johnson",
            approverDomainId: "sarah.johnson",
            role: "Hiring Manager",
            status: "Pending",
            date: "",
            comments: "",
          },
          {
            approver: "Michael Chen",
            role: "Department Head",
            status: "Pending",
            date: "",
            comments: "",
          },
          {
            approver: "Nicole Rivera",
            role: "VP Talent Acquisition",
            status: "Pending",
            date: "",
            comments: "",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-45`,
        requisitionId: "56045",
        client: "MEDIA TECH",
        jobTitle: "Technical Support Engineer",
        hiringManager: "Sarah Johnson",
        requisitionOwner: "Maria Rodriguez",
        location: "BGC Taguig",
        numberOfOpenings: "2",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Pending Approval",
        requisitionCategory: "Exempt",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "Global Services LLC",
        vertical: "Technology",
        profitCenter: "Media Tech-IT",
        functionalArea: "Information Technology",
        functionalSubArea: "Support",
        costCenter: "Media Tech-IT",
        targetHireDate: "2026-08-15",
        targetedSalary: "$62,000",
        workInOffice: "No",
        isHybrid: "Yes",
        onsiteAtLocation: "BGC Taguig",
        byod: "Yes",
        workShift: "Day Shift",
        trainer: "Marcus Brown",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "$56,000",
        midPointSalary: "$62,000",
        maximumSalary: "$72,000",
        hiringManagerTeam: "Support Team B",
        primaryRecruiter: "Maria Rodriguez",
        recruitingTeam: "Recruiting Team 2",
        primaryCoordinator: "Rebecca Santos",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2026-05-21"),
        jobPostingCity: "Taguig",
        jobPostingState: "National Capital Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        // Other approver already approved, Sarah is the LAST pending
        // approver → after Sarah approves, status flips to "Open".
        approvals: [
          {
            approver: "Michael Chen",
            role: "Department Head",
            status: "Approved",
            date: "2026-05-21",
            comments: "Approved, headcount confirmed",
          },
          {
            approver: "Sarah Johnson",
            approverDomainId: "sarah.johnson",
            role: "Hiring Manager",
            status: "Pending",
            date: "",
            comments: "",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
      {
        id: `req-${Date.now()}-46`,
        requisitionId: "56046",
        client: "T-MOBILE",
        jobTitle: "Workforce Analyst",
        hiringManager: "Sarah Johnson",
        requisitionOwner: "Grace Garay",
        location: "Davao 02",
        numberOfOpenings: "1",
        candidates: "0",
        hired: "0",
        posting: "Draft",
        postingStatus: "Not Posted",
        status: "Pending Approval",
        requisitionCategory: "Exempt",
        requisitionType: "New Position",
        employeeClass: "Full-Time",
        legalEntity: "TechCorp Inc.",
        vertical: "Telecommunications",
        profitCenter: "T-Mobile-CC",
        functionalArea: "Operations",
        functionalSubArea: "Workforce Management",
        costCenter: "T-Mobile-CC",
        targetHireDate: "2026-09-01",
        targetedSalary: "$58,000",
        workInOffice: "Yes",
        isHybrid: "No",
        onsiteAtLocation: "Davao 02",
        byod: "No",
        workShift: "Day Shift",
        trainer: "Kevin Santos",
        languageRequirements: "English",
        competencyIndicator: "Advanced",
        minimumSalary: "$52,000",
        midPointSalary: "$58,000",
        maximumSalary: "$66,000",
        hiringManagerTeam: "WFM Team",
        primaryRecruiter: "Grace Garay",
        recruitingTeam: "Recruiting Team 1",
        primaryCoordinator: "Jennifer Martinez",
        coordinatorTeam: "HR Coordinators",
        tier: "Tier 2",
        finalApprovalDate: null,
        closeDate: null,
        lastUpdatedDate: new Date().toISOString(),
        isEmailNeeded: "Yes",
        isTrainingInOffice: "No",
        willHaveDirectReports: "No",
        relocationAssistance: "No",
        immigrationAssistance: "No",
        travelRequired: "No",
        isCallPhoneNeeded: "Yes",
        isLaptopNeeded: "Yes",
        isOpsInterviewRequired: "Yes",
        trainingStartDate: "",
        trainingEndDate: "",
        programRequiresNesting: "No",
        createdAt: new Date("2026-05-22"),
        jobPostingCity: "Davao",
        jobPostingState: "Davao Region",
        jobPostingCountry: "Philippines",
        jobPostingType: "External",
        jobPostingStartDate: "",
        jobPostingEndDate: "",
        comments: [],
        // Sarah has ALREADY approved; another approver is still pending.
        // Status stays "Pending Approval" and Sarah must see ONLY the
        // view-details action (no approve/reject, no double-action).
        approvals: [
          {
            approver: "Sarah Johnson",
            approverDomainId: "sarah.johnson",
            role: "Hiring Manager",
            status: "Approved",
            date: "2026-05-22",
            comments: "Approved from my side",
          },
          {
            approver: "Robert Williams",
            role: "Finance Director",
            status: "Pending",
            date: "",
            comments: "",
          },
        ],
        jobPostingHeader: "",
        jobPostingDescription: "",
        jobPostingFooter: "",
      },
    ];
}
