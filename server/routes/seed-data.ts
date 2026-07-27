import { Router, type IRouter } from "express";

const router: IRouter = Router();

/**
 * DEPRECATED: client-side seeding has been removed. All requisition and
 * candidate seed data is now produced by the server-side seed scripts at
 * startup (see server/seed/seedCandidates.ts, seedRequisitions.ts,
 * seedFoundationObjects.ts, seedReferenceData.ts).
 *
 * This route is kept as a no-op so any cached client code or external
 * caller that still POSTs here gets a clean 200 response instead of a 404.
 */
router.post("/seed-data", (_req, res) => {
  res.json({
    message:
      "deprecated: client-side seeding is disabled. Server seeds run automatically at startup.",
    seeded: false,
  });
});

export default router;
