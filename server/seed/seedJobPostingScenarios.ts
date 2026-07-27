import { db } from "../storage.js";
import {
  requisitions as requisitionsTable,
  jobPostings as jobPostingsTable,
} from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";

type RequisitionRow = typeof requisitionsTable.$inferSelect;
type JobPostingRow = typeof jobPostingsTable.$inferSelect;
type NewJobPostingRow = typeof jobPostingsTable.$inferInsert;

const COMPARE_KEYS = [
  "postingType",
  "startDate",
  "endDate",
  "internalStartDate",
  "internalEndDate",
  "externalStartDate",
  "externalEndDate",
  "status",
] as const satisfies ReadonlyArray<keyof JobPostingRow>;

/**
 * Seed demo scenarios for the Job Postings table on three specific
 * requisitions, so the table can be demoed in different states:
 *   - 56030: 3 rows mixing Active/Inactive Posting Status
 *   - 56037: exactly 2 rows (one Internal, one External; one Active, one Inactive)
 *   - 56038: empty
 *
 * Posting Status is derived in the API (`server/routes/job-postings.ts`)
 * from `endDate`: > today => "Active", otherwise "Inactive". So we control
 * the column purely via end_date values.
 *
 * Idempotency:
 *   - 56030: only inserts missing scenario rows (detected by stable id
 *     prefix `jp-scenario-56030-`). The backfill row, if present, is kept.
 *   - 56037: ensures exactly the 2 scenario rows exist by wiping all
 *     job_postings for that requisition (removes the backfill row too)
 *     and re-inserting the scenarios — but only when the current state
 *     does not already match. Self-heals on every boot without churn.
 *   - 56038: hard-deletes all job_postings for that requisition so the
 *     table renders empty (no-op when already empty).
 */

const ACTIVE_END = "2099-12-31";
const INACTIVE_END = "2024-12-31";

type ScenarioRow = {
  idSuffix: string;
  postingTitleSuffix: string;
  postingType: "Internal" | "External";
  startDate: string;
  endDate: string;
  status: "Published" | "Draft";
};

const SCENARIO_56030: ScenarioRow[] = [
  {
    idSuffix: "1",
    postingTitleSuffix: " (External – Live)",
    postingType: "External",
    startDate: "2026-01-15",
    endDate: ACTIVE_END,
    status: "Published",
  },
  {
    idSuffix: "2",
    postingTitleSuffix: " (Internal – Live)",
    postingType: "Internal",
    startDate: "2026-02-01",
    endDate: ACTIVE_END,
    status: "Published",
  },
  {
    idSuffix: "3",
    postingTitleSuffix: " (External – Expired)",
    postingType: "External",
    startDate: "2024-08-01",
    endDate: INACTIVE_END,
    status: "Published",
  },
];

const SCENARIO_56026: ScenarioRow[] = Array.from({ length: 32 }, (_, i) => {
  const idx = i + 1;
  const isInternal = idx % 3 === 0;
  const isInactive = idx % 4 === 0;
  const startMonth = ((i % 12) + 1).toString().padStart(2, "0");
  const startDay = (((i * 3) % 27) + 1).toString().padStart(2, "0");
  return {
    idSuffix: String(idx),
    postingTitleSuffix: ` (${isInternal ? "Internal" : "External"} – ${isInactive ? "Expired" : "Live"} #${idx})`,
    postingType: isInternal ? "Internal" : "External",
    startDate: `2026-${startMonth}-${startDay}`,
    endDate: isInactive ? INACTIVE_END : ACTIVE_END,
    status: "Published",
  };
});

const SCENARIO_56037: ScenarioRow[] = [
  {
    idSuffix: "1",
    postingTitleSuffix: " (Internal – Live)",
    postingType: "Internal",
    startDate: "2026-02-15",
    endDate: ACTIVE_END,
    status: "Published",
  },
  {
    idSuffix: "2",
    postingTitleSuffix: " (External – Expired)",
    postingType: "External",
    startDate: "2024-09-01",
    endDate: INACTIVE_END,
    status: "Published",
  },
];

async function getRequisitionByBusinessId(businessId: string) {
  const rows = await db
    .select()
    .from(requisitionsTable)
    .where(eq(requisitionsTable.requisitionId, businessId));
  return rows[0] ?? null;
}

function buildValues(req: RequisitionRow, scenarioReqId: string, row: ScenarioRow): NewJobPostingRow {
  return {
    id: `jp-scenario-${scenarioReqId}-${row.idSuffix}`,
    requisitionId: req.id,
    jobPostingLinkId: `jpl-scenario-${scenarioReqId}-${row.idSuffix}`,
    postingTitle: `${req.jobTitle ?? "Job Posting"}${row.postingTitleSuffix}`,
    positionType: req.requisitionType ?? null,
    postingType: row.postingType,
    city: req.jobPostingCity ?? null,
    state: req.jobPostingState ?? null,
    country: req.jobPostingCountry ?? null,
    startDate: row.startDate,
    endDate: row.endDate,
    internalStartDate: row.postingType === "Internal" ? row.startDate : null,
    internalEndDate: row.postingType === "Internal" ? row.endDate : null,
    externalStartDate: row.postingType === "External" ? row.startDate : null,
    externalEndDate: row.postingType === "External" ? row.endDate : null,
    content: req.jobPostingContent ?? null,
    status: row.status,
  };
}

function rowMatches(existing: JobPostingRow, expected: NewJobPostingRow): boolean {
  return COMPARE_KEYS.every(
    (k) => (existing[k] ?? null) === (expected[k] ?? null),
  );
}

async function ensureScenario56030() {
  const req = await getRequisitionByBusinessId("56030");
  if (!req) return 0;

  const expectedIds = SCENARIO_56030.map((r) => `jp-scenario-56030-${r.idSuffix}`);
  const existing = await db
    .select()
    .from(jobPostingsTable)
    .where(
      and(
        eq(jobPostingsTable.requisitionId, req.id),
        inArray(jobPostingsTable.id, expectedIds),
      ),
    );
  const byId = new Map(existing.map((r) => [r.id, r]));
  let touched = 0;
  for (const row of SCENARIO_56030) {
    const id = `jp-scenario-56030-${row.idSuffix}`;
    const want = buildValues(req, "56030", row);
    const have = byId.get(id);
    if (!have) {
      await db.insert(jobPostingsTable).values(want);
      touched += 1;
    } else if (!rowMatches(have, want)) {
      // Value drift on a scenario row — restore the demo state.
      await db
        .update(jobPostingsTable)
        .set({ ...want, updatedAt: new Date() })
        .where(eq(jobPostingsTable.id, id));
      touched += 1;
    }
  }
  return touched;
}

async function ensureScenario56037() {
  const req = await getRequisitionByBusinessId("56037");
  if (!req) return 0;

  const expectedById = new Map(
    SCENARIO_56037.map((r) => [
      `jp-scenario-56037-${r.idSuffix}`,
      buildValues(req, "56037", r),
    ]),
  );
  const current = await db
    .select()
    .from(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));

  const matches =
    current.length === expectedById.size &&
    current.every((r) => {
      const want = expectedById.get(r.id);
      return want != null && rowMatches(r, want);
    });
  if (matches) return 0;

  // Hard-delete (not soft) so the requisition is in a clean known state
  // — soft-deleted rows would accumulate on every boot otherwise.
  await db
    .delete(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));

  for (const row of SCENARIO_56037) {
    await db.insert(jobPostingsTable).values(buildValues(req, "56037", row));
  }
  return SCENARIO_56037.length;
}

async function ensureScenario56038() {
  const req = await getRequisitionByBusinessId("56038");
  if (!req) return 0;

  const current = await db
    .select({ id: jobPostingsTable.id })
    .from(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));
  if (current.length === 0) return 0;

  await db
    .delete(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));
  return current.length;
}

async function ensureScenario56026() {
  const req = await getRequisitionByBusinessId("56026");
  if (!req) return 0;

  const expectedById = new Map(
    SCENARIO_56026.map((r) => [
      `jp-scenario-56026-${r.idSuffix}`,
      buildValues(req, "56026", r),
    ]),
  );
  const current = await db
    .select()
    .from(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));

  const matches =
    current.length === expectedById.size &&
    current.every((r) => {
      const want = expectedById.get(r.id);
      return want != null && rowMatches(r, want);
    });
  if (matches) return 0;

  await db
    .delete(jobPostingsTable)
    .where(eq(jobPostingsTable.requisitionId, req.id));

  for (const row of SCENARIO_56026) {
    await db.insert(jobPostingsTable).values(buildValues(req, "56026", row));
  }
  return SCENARIO_56026.length;
}

export async function seedJobPostingScenarios() {
  try {
    const a = await ensureScenario56030();
    const b = await ensureScenario56037();
    const c = await ensureScenario56038();
    const d = await ensureScenario56026();
    if (a || b || c || d) {
      console.log(
        `Job posting scenarios applied: 56030 inserted ${a}, 56037 reset ${b}, 56038 cleared ${c}, 56026 reset ${d}.`,
      );
    }
  } catch (error) {
    console.error("Error seeding job posting scenarios:", error);
  }
}
